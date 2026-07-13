# Study Tracker — Real Accounts (Cognito), Synced Across Devices

## What this is
Real email + password accounts via **Amazon Cognito**. Log in with the same
account on your phone, tablet, and laptop and you get the same data — start
on the tablet, pick it up on the laptop, it's all one account. No login, no
data: the app is fully hidden behind the login screen, so a bare link never
shows anyone's progress.

**Stack:** Cognito User Pool (accounts) → API Gateway HTTP API with a
Cognito JWT authorizer (only valid logged-in requests reach the backend) →
Lambda → DynamoDB (one row per user, holding sessions + subject colors +
theme as one JSON blob).

## 1. Deploy the backend
```bash
cd infra
terraform init
terraform apply
```
Type `yes`. Copy the three outputs it prints at the end:
- `api_endpoint`
- `user_pool_client_id`
- `aws_region_used`

## 2. Point the frontend at it
Open `frontend/script.js`, near the top:
```js
const API_BASE = "PASTE_YOUR_API_ENDPOINT_HERE";
const USER_POOL_CLIENT_ID = "PASTE_YOUR_USER_POOL_CLIENT_ID_HERE";
const COGNITO_REGION = "eu-north-1";
```
Replace each placeholder with the matching Terraform output.

## 3. Ship the frontend
```bash
aws s3 cp frontend/index.html s3://moloko-study-tracker/index.html
aws s3 cp frontend/styles.css s3://moloko-study-tracker/styles.css
aws s3 cp frontend/script.js  s3://moloko-study-tracker/script.js
```
(Commit the three files to GitHub as usual too.)

## 4. Use it
1. Open the site on any device → **Register** with an email + password
   (min 8 characters, at least one number). You're logged in immediately —
   no email verification step, by design (see note below).
2. Log study sessions as normal. Every change syncs to the cloud automatically.
3. On your other devices, open the site → you'll see the login screen →
   log in with the **same email and password** → your data shows up.
4. **Log out** clears this device's local copy of the data too, so a shared
   or borrowed device doesn't keep showing your sessions after you leave.

## Notes worth knowing

**No email verification.** Registering logs you straight in — nothing gets
emailed to confirm you own that address. That's a deliberate simplification
(no SES setup, no confirmation-code screen) for a personal tool where you're
the only real user. It does mean someone could technically register with a
fake-looking email and still get an account. If this ever needs to hold up
against strangers creating accounts, add a "forgot password" flow and real
email verification — both are standard Cognito features, just not wired up
here to keep this deployment simple.

**Tokens auto-refresh.** Cognito issues a session that's valid for an hour;
the app quietly refreshes it in the background using a longer-lived refresh
token, so you won't get logged out mid-session.

**This is still whole-state sync**, not per-field merging — if you somehow
had the app open and editing on two devices at the exact same moment, the
last one to save wins. For one person moving between devices, that's a
non-issue in practice.

## Cost
Cognito's free tier covers 10,000 monthly active users — you'll never come
close. DynamoDB on-demand + a Lambda that only runs on save/load + an HTTP
API: a few cents a month at most.

## Tearing it down
```bash
cd infra
terraform destroy
```
