# Cloud rendering on AWS Lambda: setup

Export can render on AWS Lambda instead of the PC. Editing and previews still run on the PC.
Only the final render goes to AWS.

How a render works:
1. The bridge uploads the footage the edit uses to a private S3 bucket. Each file is uploaded once.
2. Lambda renders the video in parallel.
3. The bridge downloads the MP4 into `projects/<name>/out`.

**The admin does Parts 1–3 once. Each editor does Part 4 on their own laptop.**
Use the region **Asia Pacific (Sydney) `ap-southeast-2`** everywhere. Pick it at the top right of the AWS console.

---

## Part 1: The role Lambda runs as (admin, once)

1. On any PC with this repo and `setup.ps1` done, print the role policy:
   ```
   cd remotion
   npm run lambda:policies -- role
   ```
2. In the AWS console, open **IAM → Policies → Create policy → JSON**. Paste that output.
   Name it **`remotion-lambda-policy`**.
3. Open **IAM → Roles → Create role**.
   - Trusted entity: **AWS service**. Use case: **Lambda**.
   - Attach `remotion-lambda-policy`.
   - Name it exactly **`remotion-lambda-role`**. Remotion looks for this name.

## Part 2: One IAM user per editor (admin, once per person)

1. Print the user policy:
   ```
   npm run lambda:policies -- user
   ```
2. Open **IAM → Users → Create user**.
   - Name it e.g. `editor-ravi`.
   - Do **not** give them console access.
3. Add the policy to that user. Open the user → **Add permissions → Create inline policy → JSON**.
   Paste the output from step 1 and name it `remotion-user-policy`.
4. Create their key. Open **Security credentials → Create access key → "Application running outside AWS"**.
   Give the editor the **Access key ID** and **Secret** privately. They are not shown again.
5. Make a user for yourself the same way. Parts 3 and 4 need one.

Each person has their own key, so you can turn one person off without affecting the others.
Do not use the root account's keys for any of this.

## Part 3: Deploy the function and the site (admin)

In the repo's `.env`, fill in your own `REMOTION_AWS_ACCESS_KEY_ID` and `REMOTION_AWS_SECRET_ACCESS_KEY`.
The region is already `ap-southeast-2`. Then run:

```
cd remotion
npm run lambda:check       # lists the function and site (real calls); lambda:validate checks the IAM policy
npm run lambda:function    # prints the function name, e.g. remotion-render-4-0-539-mem3008mb-disk10240mb-900sec
npm run lambda:site        # prints the Serve URL, https://remotionlambda-apsoutheast2-xxxx.s3.ap-southeast-2.amazonaws.com/sites/video-editor/index.html
```

Write down the **function name**, the **Serve URL** and the **bucket name**. The bucket name is the `remotionlambda-apsoutheast2-xxxx` part of the Serve URL.

When to run these again:
- **`lambda:site`**: after any change to `remotion/src`, such as a new composition or a style change. It overwrites the same URL, so nobody needs to change their `.env`.
- **`lambda:function`**: only after upgrading Remotion. The function name changes, so every editor updates `REMOTION_LAMBDA_FUNCTION`.

### Clean up old footage automatically
Open **S3 → the `remotionlambda-apsoutheast2-…` bucket → Management → Create lifecycle rule**:
- Name: `editor-media-30d`
- Prefix: `editor-media/`
- Action: **Expire current versions of objects** after **30** days

Without this rule, uploaded footage stays in the bucket and keeps costing money.

### New AWS accounts: raise the Lambda limit
A new account can often run only **10 Lambdas at once**, which makes renders slow or fail.
1. Check the limit with `npm run lambda:quotas`.
2. Request **1000** under **Service Quotas → AWS Lambda → Concurrent executions**. Approval usually takes a day.

---

## Part 4: Each editor's laptop

1. Clone the repo and run `setup.ps1`. The repo README covers this.
2. Open the `.env` in the repo folder and fill in:
   ```
   REMOTION_AWS_ACCESS_KEY_ID=<their key id>
   REMOTION_AWS_SECRET_ACCESS_KEY=<their secret>
   REMOTION_AWS_REGION=ap-southeast-2
   REMOTION_LAMBDA_FUNCTION=<function name from Part 3>
   REMOTION_SERVE_URL=<Serve URL from Part 3>
   REMOTION_BUCKET=<bucket name from Part 3>
   ```
3. Restart `start.cmd`.

After that, Export renders in the cloud. If the cloud render fails, the bridge renders on the laptop instead and says so.

`.env` is git-ignored. Never commit it or paste the keys into chat.

## Cost and licence
- **Lambda and S3:** about ₹1–5 per minute of finished 1080p video.
- **Data transfer:** uploading footage is free. Downloading the finished MP4 costs a little.
- **Remotion licence:** a team of **4 or more** needs a Remotion company licence (remotion.pro). Put the key in `REMOTION_LICENSE_KEY`.

## This account's setup (Dec 2026)
- The account's project only allows **Sydney (`ap-southeast-2`)**, so everything lives there.
- Function `remotion-render-4-0-539-mem3008mb-disk10240mb-900sec`
- Bucket `remotionlambda-apsoutheast2-aefyprh2md`
- Serve URL `https://remotionlambda-apsoutheast2-aefyprh2md.s3.ap-southeast-2.amazonaws.com/sites/video-editor/index.html`
- `npm run lambda:validate` always shows ❌ for S3 and Lambda here: it does not send the region, and the account denies anything outside Sydney. `npm run lambda:check` makes real calls and works.
