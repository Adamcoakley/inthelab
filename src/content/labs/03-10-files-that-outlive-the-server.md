---
phase: 3
order: 10
title: Files that outlive the server
type: lab
time: ~30 min
cost: ~$0.02/hour
buildsOn: Lab 3.9
summary: Store a file in S3, then write your first IAM policy so your server can read that one bucket and nothing else.
docs:
  - title: "What is Amazon S3?"
    url: https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html
  - title: "Blocking public access to your Amazon S3 storage"
    url: https://docs.aws.amazon.com/AmazonS3/latest/userguide/access-control-block-public-access.html
  - title: "IAM JSON policy elements"
    url: https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_elements.html
draft: false
questions:
  - q: "What's the main difference between a server's disk and an S3 bucket?"
    options:
      - "S3 is faster"
      - "A bucket isn't tied to a server"
      - "S3 can only hold text files"
      - "A disk is free and S3 isn't"
    correct: 1
    hint: "What happened to your note in Lab 3.8?"
    explain: "Terminate a server and its main disk goes too. A bucket is its own resource, reached over the network, so any number of servers can come and go while the files stay put."

  - q: "Your policy allows <code>s3:GetObject</code> on <code>arn:aws:s3:::my-bucket</code>, with no <code>/*</code>. Downloading a file is denied. Why?"
    options:
      - "S3 is down"
      - "That ARN is the bucket, not its files"
      - "GetObject only works in the console"
      - "The role needs a password"
    correct: 1
    hint: "Compare the two Resource lines in the policy."
    explain: "The bucket and the files in it have different ARNs. Listing is something you do to the bucket. Reading is something you do to a file, so that permission has to name the files: my-bucket/*."

  - q: "With the policy from this lab attached, the server runs <code>aws s3 rm</code> on the file. What happens?"
    options:
      - "The file is deleted"
      - "It's refused: AccessDenied"
      - "The bucket is deleted"
      - "It asks you to confirm"
    correct: 1
    hint: "What does the policy list?"
    explain: "The policy allows listing and reading. Deleting isn't in it, and IAM refuses anything that isn't allowed. If this server is ever broken into, the attacker can read these files but can't destroy them."
---

**What you'll do:** Put a file in an S3 bucket, watch your server get refused, and write a policy that lets it read that bucket and nothing else.

---

## Where should files live?

In Lab 3.8 you terminated a server and everything on its disk went with it. That's fine for the app, because a script can put it back. It's not fine for things you can't rebuild: photos your users uploaded, invoices, backups.

**Amazon S3** (Simple Storage Service) keeps files somewhere no single server owns. You've seen it mentioned since Phase 0; now you'll use it.

- A file in S3 is called an **object**.
- Objects live in a **bucket**, a container you create in one Region.
- There's no disk to size and no server to look after. You pay for what you store, about $0.02 per GB a month.
- AWS keeps copies in several Availability Zones for you.

<div class="diagram">
  <img
    src="/images/labs/03-10/s3-vs-disk.svg"
    alt="On the left, a server with its own disk: terminate the server and the disk goes too. On the right, two servers both reading one S3 bucket: servers come and go, and the files stay."
  />
  <div class="dcap">a disk belongs to one server; a bucket doesn't belong to any</div>
</div>

## Step 1: Create a bucket

1. Search for **S3** and open it, then choose **Create bucket**.
2. **Bucket namespace:** leave **Global namespace** chosen.
3. **Bucket name:** `{{ns}}-lab-files-` followed by **8 random digits**, like `{{ns}}-lab-files-48213907`. Make up your own. Most bucket names have to be unique across every AWS customer in the world, and everyone doing this course starts with the same words, so the digits are what make it yours. (The other namespace choice adds your account's details to the name, so it can't clash. The global one keeps the name short.)
4. Leave **Block all public access** ticked.
5. Leave everything else, and choose **Create bucket**.

<figure class="screenshot">
  <img
    src="/images/labs/03-10/create-bucket.png"
    alt="The Create bucket form: global namespace, the bucket name, and Block all public access ticked."
  />
</figure>

<div class="callout why"><b>Leave public access blocked.</b> Buckets opened to the world by mistake have leaked millions of people's records. AWS now blocks public access unless you deliberately switch it off, and most buckets never should.</div>

## Step 2: Put a file in it

Open **CloudShell**, and store your bucket's name so you don't have to keep typing it:

```bash
BUCKET={{ns}}-lab-files-YOUR_DIGITS
```

Replace `YOUR_DIGITS` with the ones you chose. Then make a small file and upload it:

```bash
echo "hello from S3" > hello.txt
aws s3 cp hello.txt s3://$BUCKET/
```

`aws s3 cp` copies files. Anything starting with `s3://` is a bucket; anything else is a normal file.

```text
upload: ./hello.txt to s3://{{ns}}-lab-files-48213907/hello.txt
```

It worked because CloudShell runs as your `admin` user, which can do anything.

## Step 3: Try from the server

SSH in to `{{ns}}-web-2`. Set the same variable there (it's a different computer, so it doesn't know about the first one), then try to read the file:

```bash
BUCKET={{ns}}-lab-files-YOUR_DIGITS
aws s3 cp s3://$BUCKET/hello.txt .
```

```text
fatal error: An error occurred (403) when calling the HeadObject operation: Forbidden
```

The server uses `{{ns}}-web-role`, and that role has no access to S3 (Lab 3.9). **403** is the status code for "you're not allowed", from Lab 0.2.

<div class="callout break"><b>Think about it first.</b> AWS has a ready-made policy called <code>AmazonS3FullAccess</code>. Attaching it would fix this in ten seconds. Why not do that?</div>

Because it would let this server read, change and delete **every file in every bucket** in your account, now and in the future. All it needs is to read one bucket. So you'll write a policy that says exactly that.

## Step 4: Write your first policy

1. Open **IAM**, choose **Roles**, then `{{ns}}-web-role`.
2. Choose **Add permissions**, then **Create inline policy**.
3. Choose **JSON**, and replace what's there with this. Replace `YOUR_DIGITS` in both places:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": "s3:ListBucket",
      "Resource": "arn:aws:s3:::{{ns}}-lab-files-YOUR_DIGITS"
    },
    {
      "Effect": "Allow",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::{{ns}}-lab-files-YOUR_DIGITS/*"
    }
  ]
}
```

4. Choose **Next**. **Policy name:** `read-lab-files`. Choose **Create policy**.

<figure class="screenshot">
  <img
    src="/images/labs/03-10/inline-policy.png"
    alt="The policy editor with two statements: ListBucket on the bucket, and GetObject on everything inside it."
  />
</figure>

You met these three words in Lab 1.2. Now read them as sentences:

- "**Allow** listing what's in **this bucket**."
- "**Allow** reading **any file inside it**." The `/*` on the end means everything in the bucket.

The two lines name different things. The first is the bucket, the second is what's in it. Leaving the `/*` off the second one is the most common mistake people make with S3 policies.

An **inline policy** belongs to one role and is deleted with it. That suits a rule this specific.

## Step 5: Try again

Back on the server, and with nothing restarted:

```bash
aws s3 ls s3://$BUCKET/
aws s3 cp s3://$BUCKET/hello.txt .
cat hello.txt
```

```text
hello from S3
```

It can take a few seconds for a new policy to reach everywhere, so if you're refused, wait a moment and try again. Now try to change something:

```bash
aws s3 cp hello.txt s3://$BUCKET/copy.txt
```

```text
upload failed: ./hello.txt to s3://{{ns}}-lab-files-48213907/copy.txt An error occurred (AccessDenied) when calling the PutObject operation
```

The full error names your role, the action (`s3:PutObject`) and the reason: no policy allows it. The server can read this bucket, and that's all.

## Step 6: Clean up

You won't need this bucket again. A bucket has to be empty before it can be deleted. Go back to CloudShell. It forgets variables when it's been idle for 20 to 30 minutes, so set yours again first:

```bash
BUCKET={{ns}}-lab-files-YOUR_DIGITS
aws s3 rm s3://$BUCKET --recursive
aws s3 rb s3://$BUCKET
```

`rm --recursive` deletes everything inside it, and `rb` ("remove bucket") deletes the bucket.

<div class="callout break"><b>There's no undo.</b> Deleting from S3 is permanent. On a real bucket you'd turn on <b>versioning</b>, which keeps old copies of files when they're changed or deleted.</div>

Then remove the policy: in IAM, open `{{ns}}-web-role`, tick `read-lab-files`, and choose **Remove**.

## Keep or delete

Keep `{{ns}}-web-2` for the next lab. If you're stopping for the day, stop it:

1. In the EC2 console, choose **Instances** and select `{{ns}}-web-2`.
2. Choose **Instance state**, then **Stop instance**, and confirm.
3. Wait until its state says **Stopped**.

You stop paying for the server and its public IP. Its disk still costs about 2 cents a day. When you start it again it gets a **new public IP**, so look that up before you connect.

## Summary

- S3 stores files outside any server, so they survive when servers don't.
- Files are objects, and they live in a bucket.
- A policy that names one bucket and two actions is safer than a ready-made "full access" one.
- The bucket (`my-bucket`) and the files in it (`my-bucket/*`) are different resources in a policy.
