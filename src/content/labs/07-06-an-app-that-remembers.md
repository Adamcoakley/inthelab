---
phase: 7
order: 6
title: An app that remembers
type: lab
time: ~45 min
cost: ~$0.04/hour
costNote: "For the database and one small server. The secret adds 40 cents a month, counted by the hour, until you delete it in the next lab."
buildsOn: Lab 7.5
summary: Put a small shop online that keeps its orders in your database. The password isn't in the code, the settings or the server, and you'll find out what happens when the server isn't allowed to ask for it.
docs:
  - title: "Create an AWS Secrets Manager secret"
    url: https://docs.aws.amazon.com/secretsmanager/latest/userguide/create_secret.html
  - title: "Permissions policy examples for AWS Secrets Manager"
    url: https://docs.aws.amazon.com/secretsmanager/latest/userguide/auth-and-access_iam-policies.html
  - title: "Using SSL/TLS to encrypt a connection to a DB instance"
    url: https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/UsingWithRDS.SSL.html
  - title: "AWS Secrets Manager pricing"
    url: https://aws.amazon.com/secrets-manager/pricing/
draft: false
questions:
  - q: "You could put the database password in the server's <b>user data</b>. Why is that a bad idea?"
    options:
      - "User data can't hold passwords"
      - "Anyone who can view the server's settings can read it"
      - "The password would expire"
      - "User data only runs once"
    correct: 1
    hint: "Where in the console can you read a server's user data?"
    explain: "User data is stored as plain text with the server's settings, and any program on the server can read it too. A secret is kept apart from both, and only a role you've allowed can ask for it."

  - q: "The shop's page says <code>AccessDenied</code> when it reads the secret. The database is running, and the security groups are right. What's missing?"
    options:
      - "A route to the internet"
      - "A policy on the server's role"
      - "The database's password"
      - "A rule in the database's security group"
    correct: 1
    hint: "Access denied is an answer. Who answered?"
    explain: "The request reached Secrets Manager, and it said no. That's IAM, not the network. The server's role needs a policy that allows <code>secretsmanager:GetSecretValue</code> on this secret."

  - q: "Someone breaks into the shop and gets the <code>shop_app</code> password. What can they do to the <code>orders</code> table?"
    options:
      - "Delete it"
      - "Read it and add to it"
      - "Nothing at all"
      - "Change the admin password"
    correct: 1
    hint: "What did you GRANT?"
    explain: "You gave <code>shop_app</code> two permissions: SELECT and INSERT. That's still a bad day, because they can read every order. But they can't delete or change any, and they can't touch the rest of the database."
---

**What you'll do:** Give a small shop somewhere to keep its orders, and keep the database's password out of it.

---

## Where do you put the password?

In Lab 7.5 you typed the database's password yourself. An app can't do that. It has to connect on its own, at three in the morning, on a server that didn't exist ten minutes ago. So the password has to be somewhere the app can find it.

The easy places are all bad ones:

- **In the code.** Everyone who can read the code has the password, and so does every copy of the code.
- **In the user data.** It's saved as plain text with the server's settings, for anyone who can open them.
- **In the AMI.** Every server made from it has a copy. To change the password, you'd have to make a new AMI.

**AWS Secrets Manager** is a safe for things like this. The app keeps only the **name** of the secret. When it needs the password, it asks, and the server's role decides whether it gets an answer. It's how your server read files from S3 in Lab 3.10.

<div class="diagram">
  <img
    src="/images/labs/07-06/secret-flow.svg"
    alt="The shop server has a role, and no password. First it asks Secrets Manager for the secret, which the role allows. Then it connects to the RDS database on port 3306 with the username and password from the secret."
    style="width:100%;height:auto;display:block;margin:0;border:0;border-radius:0;box-shadow:none;position:relative;z-index:1;"
  />
  <div class="dcap">the app knows the secret's name; the role lets it read what's inside</div>
</div>

## Before you start

You need three things from Lab 7.5: the database `{{ns}}-db`, its `orders` table, and the `{{ns}}-db-shell` tab. If that tab has closed, make it again, as in Step 5 there. If the database is stopped, start it: **Actions**, then **Start**. If you deleted it, do Lab 7.5 again from Step 3 to Step 6.

## Step 1: Give the app its own user

You've been signing in to the database as `admin`, which can do anything, including delete it all. The shop needs to do two things: show orders, and add new ones. So it gets a user that can do those two things and nothing else.

First, a password. Don't make one up: let AWS do it. Open a **normal** CloudShell tab. (The `{{ns}}-db-shell` one is in a private subnet, so it can't reach Secrets Manager.) Run:

```bash
aws secretsmanager get-random-password --password-length 30 --exclude-punctuation --query RandomPassword --output text
```

It prints 30 random letters and numbers. Keep this tab open: you'll need the password twice, and then never again.

Now go to `{{ns}}-db-shell` and connect as `admin`, as you did in Lab 7.5. Run these one at a time, with your password in the first one:

```sql
CREATE USER 'shop_app'@'%' IDENTIFIED BY 'YOUR-GENERATED-PASSWORD';
GRANT SELECT, INSERT ON shop.orders TO 'shop_app'@'%';
```

- `'%'` means the user can connect from any address. The database's security group already decides which servers can get that far.
- `GRANT` gives it two permissions on one table: `SELECT` to read rows, and `INSERT` to add them.

It's **least privilege** again (Lab 3.9), this time inside the database.

## Step 2: Put the password in the safe

1. Search for **Secrets Manager** and open it. Choose **Store a new secret**.
2. **Secret type:** **Other type of secret**.
3. Under **Key/value pairs**, choose **+ Add row** twice, so you have three. Type the names on the left exactly like this, in small letters, because the app looks for them:
    - `host`: your database's endpoint, from Lab 7.5
    - `username`: `shop_app`
    - `password`: the one you generated

<figure class="screenshot">
  <img
    src="/images/labs/07-06/secret-rows.png"
    alt="Three key/value rows in a new secret: host, username and password."
  />
</figure>

4. Choose **Next**. **Secret name:** `{{ns}}-shop-db`
5. Choose **Next**, leave rotation off, choose **Next** again, then **Store**.
6. Open `{{ns}}-shop-db` and copy its **Secret ARN**. You need it in Step 4. (If it isn't in the list yet, refresh.)

You can close the tab with the password in it now. If you ever need it, it's in the safe.

## Step 3: Launch the shop

Launch a server the same way as before, with these settings:

1. **Name:** `{{ns}}-shop`. **AMI:** **Amazon Linux 2023**. **Instance type:** `t3.micro`.
2. **Key pair:** **Proceed without a key pair**.
3. Under **Network settings**, choose **Edit**. **VPC:** `{{ns}}-vpc`. **Subnet:** `{{ns}}-public-a`. **Auto-assign public IP:** **Enable**.
4. **Firewall:** choose **Select existing security group**, then tick **two**: `{{ns}}-web-sg` and `{{ns}}-app-sg`.

<figure class="screenshot">
  <img
    src="/images/labs/07-06/two-groups.png"
    alt="Network settings: your VPC, {{ns}}-public-a, Auto-assign public IP enabled, and both {{ns}}-web-sg and {{ns}}-app-sg selected."
  />
</figure>

5. Open **Advanced details**. **IAM instance profile:** `{{ns}}-ssm-role`.
6. Paste this into **User data**, then choose **Launch instance**:

```bash
#!/bin/bash
set -e
dnf install -y python3-pip
mkdir -p /opt/shop
cd /opt/shop
curl -fsSL https://inthelab.ie/files/shop-server.py -o shop-server.py
echo "aea7f7453cf47702e6eb9abf3479e1219fbb1d3cfabaea7e71cc1dd9890e208f  shop-server.py" | sha256sum --check
curl -fsSL https://inthelab.ie/files/shop.service -o /etc/systemd/system/shop.service
curl -fsSL https://truststore.pki.rds.amazonaws.com/eu-west-1/eu-west-1-bundle.pem -o rds-ca.pem
python3 -m venv venv
venv/bin/pip install pymysql==1.1.2
echo "SECRET_ID={{ns}}-shop-db" > settings
systemctl daemon-reload
systemctl enable --now shop
```

You know most of it from Lab 3.8. These lines are new:

- `rds-ca.pem` is AWS's list of who can vouch for its databases. The app uses it to check that it's talking to a real RDS database, over an encrypted connection.
- `pip install pymysql` adds what Python needs to talk to MySQL.
- `SECRET_ID` is the app's only setting. It's the name of a secret, not the secret.

<div class="callout why"><b>Why two security groups?</b> A server can have more than one, and their rules add up. <code>{{ns}}-web-sg</code> lets visitors in on port 80. <code>{{ns}}-app-sg</code> is the one the database's rule looks for.</div>

<div class="callout why"><b>Why a public subnet this time?</b> To keep this lab cheap. The app has to reach Secrets Manager, and from a private subnet that takes a NAT gateway or a VPC endpoint, which you'd pay for by the hour as well. For a real shop, it's worth it: the servers would be in private subnets, behind your load balancer.</div>

## Step 4: Open it

Give it a minute after it says **Running**. Then open `http://YOUR_PUBLIC_IP`, with the server's **Public IPv4 address**.

<figure class="screenshot">
  <img
    src="/images/labs/07-06/denied.png"
    alt="The shop's page says: AccessDenied: this server's role isn't allowed to read the secret."
  />
</figure>

<div class="callout break"><b>Think about it first.</b> The server has a role, <code>{{ns}}-ssm-role</code>. What does that role allow? What would you have to add?</div>

The role was made for Session Manager, and that's all it can do. Nothing in it mentions secrets, so the answer is no. You've had this before, with S3.

1. Open **IAM**, choose **Roles**, then `{{ns}}-ssm-role`.
2. Choose **Add permissions**, then **Create inline policy**, then **JSON**.
3. Replace what's there with this. Put the ARN you copied in Step 2 in place of `YOUR-SECRET-ARN`:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": "secretsmanager:GetSecretValue",
      "Resource": "YOUR-SECRET-ARN"
    }
  ]
}
```

4. Choose **Next**. **Policy name:** `read-shop-secret`. Choose **Create policy**.

Read it as a sentence: "**Allow** reading the value of **this one secret**." It can't list your other secrets, or change this one.

Wait about ten seconds and refresh the shop. You don't need to restart anything. Coffee and tea are there: the two orders you typed by hand in Lab 7.5.

## Step 5: Order something

Type `cake` and choose **Order**.

<figure class="screenshot">
  <img
    src="/images/labs/07-06/orders.png"
    alt="The shop's page lists three orders: cake, tea and coffee, with their times."
  />
</figure>

Is it really in the database? Ask it. In `{{ns}}-db-shell`:

```sql
SELECT * FROM shop.orders;
```

Three rows. The web page and your SQL are looking at the same table.

Now look for the password on the server. In the EC2 console, select `{{ns}}-shop`, choose **Connect**, then **Session Manager**, and run:

```bash
cat /opt/shop/settings
```

```text
SECRET_ID={{ns}}-shop-db
```

That's everything it knows. While the app is running, the password is in its memory. It's never written to the disk.

## Step 6: Lose the server

In Lab 3.8, you terminated a server and everything on it went with it. Do that to the shop.

1. Select `{{ns}}-shop`. Choose **Actions**, **Image and templates**, then **Launch more like this**. The form opens with the same subnet, security groups, role and user data.
2. **Key pair:** **Proceed without a key pair**. Check that the **Summary** says **2 security groups**, and choose **Launch instance**.
3. Go back to the list and terminate the **old** one: **Instance state**, then **Terminate (delete) instance**. The new one has a later **Launch time**.

Give the new server a minute, then open its **new** public IP.

Coffee, tea and cake are all there. Look at the bottom of the page: it's a different server. When we ran it, the new shop was answering 51 seconds after we launched it.

Nobody typed a password into it, either. It started with a name and a role, and that was enough.

<div class="callout why"><b>Passwords should change.</b> With a little more setup, Secrets Manager can change a password on a schedule, which it calls <b>rotation</b>. This app reads the secret again about once a minute, so it would pick up the new one without a restart. That's hard to do when the password is written in the code.</div>

## Keep or delete

**Going straight to the next lab?** Keep everything. You're about to lose the data on purpose, and get it back.

**Stopping here?**

- **`{{ns}}-db`:** choose **Actions**, then **Stop temporarily**. You still pay for its disk, about 8 cents a day. AWS starts it again by itself after **seven days**, so don't leave it longer than that.
- **`{{ns}}-shop`:** stop it. It gets a new public IP when you start it again.
- **`{{ns}}-shop-db`:** keep it. It's 40 cents a month.

## Summary

- An app shouldn't contain its own password. Give it the name of a secret, and a role that's allowed to read it.
- A policy for one secret and one action is all it needs.
- Give the app its own database user, with only the permissions it uses.
- With the data in a database and the password in Secrets Manager, you can replace the server at any time.
