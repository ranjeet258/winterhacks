# Deploy Raahat in your own AWS account

## Quick release using AWS CloudShell

From the repository root with Node 24 and Python 3 installed, run `npm ci`, `npm run build` and `npm run package:cloudshell`. This generates `.artifacts/raahat-cloudshell.zip` with the compiled app, tour, Lambda, templates and deployment script. The release excludes device data, credentials, development files and local databases.

1. Open [AWS CloudShell in Mumbai](https://ap-south-1.console.aws.amazon.com/cloudshell/home?region=ap-south-1) in the account for the hackathon. In **Actions**, choose **Upload file** and select `raahat-cloudshell.zip`. Leave it zipped.
2. Run the command below from the directory containing that ZIP. The [CloudShell environment](https://docs.aws.amazon.com/cloudshell/latest/userguide/vm-specs.html) supplies the AWS SDK. The program uses the signed-in AWS identity.

```sh
python3 raahat-cloudshell.zip --deploy
```

3. Wait for **Verified live demo** and **Community**. The script verifies the API and a separate temporary demo board, then publishes the built website and checks the deployed HTML and assets. The community remains separate. Uploading the archive alone does not deploy. The `--check` option runs local package checks only.

The deployment is a public hackathon pilot in `ap-south-1`. Hosting, traffic, logs and storage can incur charges. The `raahat-winter-hosting` stack creates the Amplify app, its main branch and a private S3 artifact bucket with 30-day expiry. The `raahat-winter-api` stack creates the HTTP API, Node.js Lambda, a scoped execution role, logs and DynamoDB table. The API allows the generated site origin. Optional Bedrock and road routing stay off. The public endpoint uses browser-based ownership and request throttling. Only use consented test data.

Rerun the command with a new ZIP to update this release. The installer refuses to change unrelated stacks. If a stack rolls back, check its CloudFormation events before retrying. To retire this release, first export any needed records. Deleting the API stack removes the board. After the API is retired, empty only its dedicated release bucket before deleting the hosting stack. Check for any remaining charges.

## Alternative manual deployment

This guide leaves all cloud actions to you. The local server, unit tests, browser suite and build commands do not deploy infrastructure. Do not put AWS credentials in a Vite variable, repository, screen recording or chat.

## 1. Prepare the bundles

Use Node.js 24, [AWS CLI v2](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html) and a current [AWS SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html). The examples use PowerShell from the project root. Use an authorized profile and confirm the account and region privately. Set a budget alert. It does not enforce a spending cap.

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run build
npm.cmd run package:web
```

The build puts a prebundled Lambda at `.artifacts/function/index.js`. The first package command prepares a small setup page at `.artifacts/raahat-start.zip`. The app ZIP made without an endpoint uses same-origin requests and will need repackaging below.

## 2. Get the frontend origin

In [Amplify Hosting manual deployment](https://docs.aws.amazon.com/amplify/latest/userguide/manual-deploys.html), create an app without Git and upload the **start ZIP**. Copy the exact assigned HTTPS origin, including its branch subdomain. Do not add a slash, path or query. This placeholder avoids deploying the API with wildcard CORS.

## 3. Deploy the SAM backend

```powershell
$env:AWS_PROFILE = "your-profile"
$env:AWS_DEFAULT_REGION = "ap-south-1"
aws sts get-caller-identity
sam validate --lint --template-file template.yaml
sam deploy --guided --template-file template.yaml --stack-name raahat --region ap-south-1 --capabilities CAPABILITY_IAM
```

Use your own profile name. SAM packages the prebundled function directly using the template's CodeUri. Use the same region for subsequent commands. During the [guided deployment](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/using-sam-cli-deploy.html), supply **WebOrigin** from step 2 and leave **EnableRouting** false and **VisionModel** empty at first. Review the changeset. SAM may flag the open HTTP API. The handler checks device ownership on board operations, but there is no login gate or managed identity provider. Only deploy as a limited pilot if you accept public invocation and its cost. CORS limits browsers, not all clients.

The stack creates an HTTP API, a Node.js Lambda, an execution role, a DynamoDB table and a CloudWatch log group. The function can read and conditionally write its own table. Optional permissions are conditional. Logs are retained for seven days.

## 4. Connect the frontend

```powershell
$api = aws cloudformation describe-stacks --stack-name raahat --region ap-south-1 --query "Stacks[0].Outputs[?OutputKey=='ApiUrl'].OutputValue | [0]" --output text
Invoke-RestMethod "$api/api/health"
npm.cmd run package:web -- "$api"
```

Upload **.artifacts/raahat-web.zip** to the **same Amplify app and branch**. The packaging command embeds the public API URL, with index.html at the ZIP root. To rebuild after any changes, run npm.cmd run build and package:web with the endpoint again. If the web origin changes, redeploy the backend with the new WebOrigin parameter.

## 5. Verify before recording

1. Check the deployed demo in a clean browser, then open its invitation in another browser profile. Confirm both see the same change. The separate community board uses `?board=community`.
2. Try the three-party flow in the README. Deny camera access and test numeric entry. Verify that an already used code cannot deliver more items.
3. In the AWS console, match the Lambda log action and revision to the DynamoDB revision for the same run. Show only sanitized evidence. Avoid showing keys, codes, participant data or raw items.
4. If API calls fail, check the browser origin against WebOrigin, the endpoint baked into the ZIP, then API Gateway and CloudWatch. If the street layer fails, the area sketch remains usable.

## Optional features

- For driving estimates, set EnableRouting to true on an updated deployment in a supported region. Choose a destination and request the estimate on a matched pickup. This calls [CalculateRoutes](https://docs.aws.amazon.com/location/latest/APIReference/API_CalculateRoutes.html). The duration is advisory and omits parking and handoff time.
- To add image suggestions, set VisionModel to an enabled regional image-capable foundation model ID that supports the [Bedrock Converse API](https://docs.aws.amazon.com/bedrock/latest/userguide/conversation-inference.html). The IAM policy targets that specific regional foundation model. Cross-region inference profiles are outside this template. Manual input remains available.
- To use Amazon Location map tiles, create a [map-only browser API key](https://docs.aws.amazon.com/location/latest/developerguide/using-apikeys.html) restricted to your app domain and required read actions. Put VITE_MAP_KEY and VITE_MAP_REGION in an ignored .env.local file before rebuilding. This browser key is visible to users. Never put an AWS access key or secret here.
- Anyone who can reach enabled optional endpoints can incur charges. Keep them off outside a controlled pilot. Add managed authentication and cost controls before inviting the wider public.

## Cleanup

After judging, save needed records and check retention requirements. To remove the test deployment, delete the Amplify app and any optional map key, and use `sam delete --stack-name raahat --region ap-south-1` only when you intend to delete the stack and its table. Review remaining resources and charges in your account.
