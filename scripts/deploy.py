"""Run inside the signed-in user's AWS CloudShell. No local credentials in this archive."""
import argparse
from hashlib import sha256
from io import BytesIO
import json
import re
import secrets
import sys
import time
from urllib.request import Request, urlopen
from urllib.error import URLError
from zipfile import ZipFile, ZIP_DEFLATED

TAG = {'Key': 'RaahatRelease', 'Value': 'winter-pilot-v1'}
HOSTING, BACKEND = 'raahat-winter-hosting', 'raahat-winter-api'
REGION = 'ap-south-1'

def log(*args):
    print(*args, flush=True)

def site_zip(bundle, api):
    if not re.fullmatch(r'https://[a-z0-9-]+\.execute-api\.ap-south-1\.amazonaws\.com', api):
        raise ValueError('Expected the Raahat API Gateway URL in Mumbai')
    result = BytesIO()
    with ZipFile(result, 'w', ZIP_DEFLATED, compresslevel=3) as out:
        for name in bundle.namelist():
            if not name.startswith('web/'):
                continue
            body = bundle.read(name)
            if name == 'web/index.html':
                meta = b'<meta name="raahat-api" content=""'
                if body.count(meta) != 1:
                    raise ValueError('Missing runtime config')
                body = body.replace(meta, b'<meta name="raahat-api" content="' + api.encode() + b'"')
            out.writestr(name[4:], body)
    return result.getvalue()

def function_template(bundle, bucket, key):
    original = bundle.read('template.yaml').decode()
    if original.count('CodeUri: .artifacts/function/') != 1:
        raise ValueError('Check the Lambda artifact location')
    return original.replace('CodeUri: .artifacts/function/', f'CodeUri: s3://{bucket}/{key}')

def check(bundle):
    assert bundle.testzip() is None
    assert len(json.loads(bundle.read('hosting.json'))['Resources']) == 3
    with ZipFile(BytesIO(bundle.read('function.zip'))) as code:
        assert code.namelist() == ['index.js'] and code.testzip() is None
    api = 'https://example.execute-api.ap-south-1.amazonaws.com'
    assert 's3://example/code.zip' in function_template(bundle, 'example', 'code.zip')
    with ZipFile(BytesIO(site_zip(bundle, api))) as web:
        html = web.read('index.html').decode()
        assert api in html and web.testzip() is None
        for path in re.findall(r'(?:src|href)="/([^"]+)"', html):
            assert path in web.namelist(), path
        assert 'tour.mp4' in web.namelist() and 'tour.vtt' in web.namelist()
        assert all(not n.startswith(('/', '.', 'api/', 'web/')) for n in web.namelist())
    log('Release checked. Frontend, Lambda and endpoint wiring passed.')

def existing(cfn, name):
    from botocore.exceptions import ClientError
    try:
        record = cfn.describe_stacks(StackName=name)['Stacks'][0]
    except ClientError as e:
        if e.response['Error']['Code']=='ValidationError' and 'does not exist' in str(e):
            return None
        raise
    if TAG not in record.get('Tags', []):
        sys.exit('Stopping before changing an unrelated stack named ' + name)
    return record

def deploy_stack(cfn, name, template, parameters=None):
    from botocore.exceptions import ClientError, WaiterError
    seen = existing(cfn, name)
    args = dict(StackName=name, TemplateBody=template, Tags=[TAG],
                Parameters=[{'ParameterKey':k,'ParameterValue':v} for k,v in (parameters or {}).items()])
    if name == BACKEND:
        args['Capabilities'] = ['CAPABILITY_IAM','CAPABILITY_AUTO_EXPAND']
    status = seen['StackStatus'] if seen else ''
    wait = None
    if status in ('CREATE_IN_PROGRESS','UPDATE_IN_PROGRESS','UPDATE_COMPLETE_CLEANUP_IN_PROGRESS'):
        wait = 'stack_create_complete' if status=='CREATE_IN_PROGRESS' else 'stack_update_complete'
        log('Waiting for previous deployment', name)
        cfn.get_waiter(wait).wait(StackName=name, WaiterConfig={'Delay':8,'MaxAttempts':120})
        return deploy_stack(cfn, name, template, parameters)
    if not seen:
        log('Creating', name)
        cfn.create_stack(**args)
        wait = 'stack_create_complete'
    elif status in ('CREATE_COMPLETE','UPDATE_COMPLETE','UPDATE_ROLLBACK_COMPLETE'):
        try:
            cfn.update_stack(**args)
            wait = 'stack_update_complete'
            log('Updating', name)
        except ClientError as e:
            if 'No updates are to be performed' not in str(e):
                raise
    else:
        sys.exit(f'Review {name} in CloudFormation. Current status is {status}. No stack was removed.')
    if wait:
        try:
            cfn.get_waiter(wait).wait(StackName=name, WaiterConfig={'Delay':8,'MaxAttempts':120})
        except WaiterError:
            for event in cfn.describe_stack_events(StackName=name)['StackEvents'][:16]:
                if event['ResourceStatus'].endswith('_FAILED'):
                    log(event['LogicalResourceId'],event.get('ResourceStatusReason','')[:400])
            raise
    current=existing(cfn,name)
    return {item['OutputKey']:item['OutputValue'] for item in current['Outputs']}

def read(url, headers=None):
    with urlopen(Request(url, headers=headers or {}), timeout=20) as response:
        return response.read(), response.headers

def verify_api(api, origin):
    for attempt in range(10):
        try:
            health=json.loads(read(api+'/api/health')[0])
            assert health.get('ok') and health.get('cloud')
            data,headers=read(api+'/api/board',{'Origin':origin,
                  'Authorization':'Bearer '+secrets.token_hex(32),'X-Demo':secrets.token_hex(12)})
            board=json.loads(data)
            assert board.get('demo') and board.get('cloud') and len(board['posts'])>=3
            assert headers.get('access-control-allow-origin')==origin
            log('Lambda, CORS and DynamoDB demo board verified.')
            return
        except (URLError,AssertionError,TimeoutError, ValueError):
            if attempt==9: raise
            time.sleep(5)

def publish(amp, site, payload):
    target = dict(appId=site['AppId'], branchName='main')
    deployment=amp.create_deployment(**target)
    req=Request(deployment['zipUploadUrl'], data=payload, method='PUT',
                headers={'Content-Type':'application/zip'})
    with urlopen(req,timeout=120) as response:
        if response.status!=200:
            sys.exit('Amplify rejected the ZIP upload')
    target['jobId']=deployment['jobId']
    amp.start_deployment(**target)
    log('Amplify deployment started.',target['jobId'])
    for _ in range(100):
        job=amp.get_job(**target)['job']['summary']
        if job['status']=='SUCCEED':
            return
        if job['status'] in ('CANCELLED','FAILED'):
            sys.exit('Amplify job '+job['status'])
        time.sleep(6)
    sys.exit('Check the running job in Amplify before trying again.')

def deploy(bundle):
    import boto3
    session=boto3.Session(region_name=REGION)
    account=session.client('sts').get_caller_identity()['Account']
    log('AWS account ending',account[-4:],'region',REGION)
    cfn=session.client('cloudformation')
    for name in (HOSTING,BACKEND):
        existing(cfn,name)
    site=deploy_stack(cfn,HOSTING,bundle.read('hosting.json').decode())
    origin=site['SiteURL']
    expected='https://main.'+site['AppId']+'.amplifyapp.com'
    if origin!=expected: sys.exit('Unexpected hosting domain. Review the hosting stack.')
    blob=bundle.read('function.zip')
    key='lambda/'+sha256(blob).hexdigest()+'.zip'
    session.client('s3').put_object(Bucket=site['Bucket'],Key=key,Body=blob,ExpectedBucketOwner=account)
    params={'WebOrigin':origin,'EnableRouting':'false','VisionModel':''}
    stack=deploy_stack(cfn,BACKEND,function_template(bundle,site['Bucket'],key),params)
    api=stack['ApiUrl']
    payload=site_zip(bundle,api)
    log('API',api)
    verify_api(api,origin)
    publish(session.client('amplify'),site,payload)
    for attempt in range(30):
        try:
            html=read(origin+'/?release='+secrets.token_hex(4))[0].decode()
            assert api in html
            with ZipFile(BytesIO(payload)) as files:
                assert files.read('index.html').decode().strip()==html.strip()
            for asset in re.findall(r'(?:src|href)="(/assets/[^"]+)"',html):
                assert read(origin+asset)[0]
            log('Verified live demo',origin+'/')
            log('Community',origin+'/?board=community')
            return
        except (URLError,AssertionError,TimeoutError,ValueError):
            if attempt==29:
                log('Amplify finished but verification did not complete at',origin)
                raise
            time.sleep(6)

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    group=parser.add_mutually_exclusive_group(required=True)
    group.add_argument('--check',action='store_true')
    group.add_argument('--deploy',action='store_true')
    args=parser.parse_args()
    with ZipFile(sys.argv[0]) as archive:
        check(archive)
        if args.deploy:deploy(archive)
