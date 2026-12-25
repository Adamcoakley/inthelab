---
phase: 5
order: 3
title: No keys, no open ports
type: lab
time: ~30 min
cost: ~$0.08/hour
costNote: "Charged for as long as the NAT gateway exists. Session Manager itself is free."
buildsOn: Lab 5.2
summary: Connect to your private server with Session Manager, then close port 22 and retire the bastion.
docs:
  - title: "AWS Systems Manager Session Manager"
    url: https://docs.aws.amazon.com/systems-manager/latest/userguide/session-manager.html
  - title: "Configure instance permissions for Systems Manager"
    url: https://docs.aws.amazon.com/systems-manager/latest/userguide/setup-instance-permissions.html
  - title: "Troubleshooting managed node availability"
    url: https://docs.aws.amazon.com/systems-manager/latest/userguide/troubleshooting-managed-instances.html
draft: false
questions:
  - q: "How does Session Manager reach a server with no inbound rules?"
    options:
      - "It uses a hidden SSH port that security groups can't block"
      - "The agent on the server connects out to Systems Manager"
      - "It goes through the bastion"
      - "It uses the NAT gateway's public IP to connect in"
    correct: 1
    hint: "Which direction does the agent's connection go?"
    explain: "The agent starts an outbound HTTPS connection to Systems Manager. Your session rides on that connection, so nothing ever has to connect in, and the security group needs no inbound rules."

  - q: "You attached the role, but the server still shows <b>Not connected</b> after a few minutes. What's the quickest thing to try?"
    options:
      - "Add an inbound rule for port 443"
      - "Reboot it, so the agent gets credentials"
      - "Create a new key pair"
      - "Delete the S3 endpoint"
    correct: 1
    hint: "The agent was already running before it had a role."
    explain: "The agent checks for credentials on a timer, and after failing it can wait a while before checking again. Rebooting restarts it, so it finds the role straight away. Inbound rules have nothing to do with it: the agent only connects out."

  - q: "You delete the NAT gateway and keep everything else. Will Session Manager still connect to <code>{{ns}}-app-1</code>?"
    options:
      - "Yes, Session Manager doesn't need the network"
      - "Yes, it goes through the S3 endpoint"
      - "No, the agent has no way to reach Systems Manager"
      - "No, because the role is removed too"
    correct: 2
    hint: "Lab 5.2: what still worked when you took the NAT route away?"
    explain: "The S3 endpoint only reaches S3. Systems Manager is a different service, so with no NAT gateway (and no interface endpoints for Systems Manager) the agent can't connect out, and the server shows as not connected."
---

**What you'll do:** Connect to your private server through the AWS console with **Session Manager**: no SSH key, no bastion, and no inbound rules at all.

---

## What the bastion costs you

Your bastion works, but look at what it needs:

- A server running all the time, with a public IP.
- Port 22 open to your IP, which changes whenever your network does.
- An SSH key on your laptop. Anyone who copies it can get in, and you can't tell who used it.

Many companies have replaced their bastions with something that needs none of those.

## How Session Manager works

**AWS Systems Manager** is a set of tools for looking after servers. One of them, **Session Manager**, gives you a terminal on a server from the AWS console.

It works because of a small program called the **SSM Agent**, which is already installed on Amazon Linux. The agent connects **out** to Systems Manager over HTTPS (port 443) and keeps that connection open. When you start a session, it travels over that connection.

<div class="diagram">
  <img
    src="/images/labs/05-03/ssm-outbound.svg"
    alt="You open a session in the console. The SSM Agent on app-1 has already connected out to Systems Manager through the NAT gateway, and your session travels over that connection, so app-sg needs no inbound rules."
    style="width:100%;height:auto;display:block;margin:0;border:0;border-radius:0;box-shadow:none;position:relative;z-index:1;"
  />
  <div class="dcap">the server connects out; you never connect in</div>
</div>

Nothing ever connects in to the server. So its security group needs no inbound rules, and there's no SSH key to lose.

For that to work, the agent needs two things:

1. **A way out** to Systems Manager. Your NAT gateway gives it that.
2. **Permission** to talk to Systems Manager. That comes from an IAM role, the same way your server got permissions in Lab 3.9.

## Step 1: See it fail

1. In the EC2 console, select `{{ns}}-app-1`, then choose **Connect**.
2. Choose **SSM Session Manager**.

You can't connect yet, and the page tells you why:

<figure class="screenshot">
  <img
    src="/images/labs/05-03/ssm-not-connected.png"
    alt="The SSM Session Manager tab showing Not connected, a warning that no IAM instance profile is attached, and the error SSM Agent unable to acquire credentials."
  />
</figure>

- **Not connected:** Systems Manager has never heard from this server.
- **IAM instance profile is not attached:** the server has no role. An **instance profile** is how a role is attached to an EC2 instance; the console creates one for you whenever you create a role for EC2.
- **SSM Agent unable to acquire credentials:** the agent is running and it can reach AWS, but it has no permission to say who it is.

The way out works. The permission is missing.

<div class="callout why"><b>What's DHMC?</b> <b>Default Host Management Configuration</b> is a Systems Manager setting that gives every server in a Region these permissions automatically. It's useful when you manage hundreds of servers. Here you'll attach the role yourself, so you can see exactly what it does.</div>

## Step 2: Create a role for Systems Manager

1. Open **IAM**, choose **Roles**, then **Create role**.
2. **Trusted entity type:** **AWS service**
3. **Service or use case:** **EC2**, and leave **EC2** selected under **Use case**.
4. Choose **Next**.
5. Search for `AmazonSSMManagedInstanceCore` and tick it.

<figure class="screenshot">
  <img
    src="/images/labs/05-03/ssm-policy.png"
    alt="The permissions policies list filtered to AmazonSSMManagedInstanceCore, which is ticked."
  />
</figure>

This AWS managed policy holds what the agent needs to register with Systems Manager and carry sessions, and nothing more. It doesn't let the server read your S3 buckets or change other servers.

6. Choose **Next**.
7. **Role name:** `{{ns}}-ssm-role`
8. Choose **Create role**.

## Step 3: Attach it to the server

1. In the EC2 console, select `{{ns}}-app-1`.
2. Choose **Actions**, **Security**, then **Modify IAM role**.
3. **IAM role:** `{{ns}}-ssm-role`
4. Choose **Update IAM role**.

<figure class="screenshot">
  <img
    src="/images/labs/05-03/attach-role.png"
    alt="The Modify IAM role page for {{ns}}-app-1, with {{ns}}-ssm-role chosen."
  />
</figure>

The agent checks for credentials on a timer, so it can take a few minutes to notice. If the status still says **Not connected** after five minutes, reboot the server to restart the agent: **Instance state**, **Reboot instance**, then wait a minute.

## Step 4: Connect

1. Select `{{ns}}-app-1`, choose **Connect**, then **SSM Session Manager**. Choose the refresh button if it still shows the old status.

<figure class="screenshot">
  <img
    src="/images/labs/05-03/ssm-connected.png"
    alt="The SSM Session Manager tab showing Ping status Online and Session Manager connection status Connected."
  />
</figure>

**Ping status** is **Online**: the agent is in touch with Systems Manager. **Connected** means you can start a session.

2. Choose **Connect**.

A terminal opens in your browser. Check who you are and where:

```bash
whoami
hostname
```

```text
ssm-user
ip-10-0-2-223.eu-west-1.compute.internal
```

Your hostname shows your server's private IP, so it'll be different.

<figure class="screenshot">
  <img
    src="/images/labs/05-03/ssm-session.png"
    alt="A Session Manager terminal showing whoami returning ssm-user and the server's hostname."
  />
</figure>

You're on your private server, from the AWS console, with no key.

- **ssm-user** is an account the agent creates for sessions. It's allowed to use `sudo`, like `ec2-user`.
- The prompt reads `sh-5.2$` because sessions start in a simpler shell called `sh`. Type `bash` if you want the prompt you're used to.

## Step 5: Close port 22

Session Manager doesn't need any inbound rules, so remove the one you added for the bastion.

1. In the EC2 console, choose **Security Groups** and select `{{ns}}-app-sg`.
2. Open the **Inbound rules** tab and choose **Edit inbound rules**.
3. Choose **Delete** next to the SSH rule, then **Save rules**.

<figure class="screenshot">
  <img
    src="/images/labs/05-03/no-inbound.png"
    alt="Editing {{ns}}-app-sg's inbound rules: This security group has no inbound rules."
  />
</figure>

Start a new session from **Connect**, and run something that needs the internet:

```bash
sudo dnf check-update --refresh
```

```text
Amazon Linux 2023 repository
Amazon Linux 2023 Kernel Livepatch repository
```

It works with no inbound rules at all. Nothing on the internet, or in your VPC, can connect to this server, and you can still manage it.

To end a session, choose **Terminate session** at the top right. Systems Manager keeps a record of every session, with who started it and when, under **Session Manager**, **Session history**. A shared SSH key can't tell you that: everyone who uses it logs in as `ec2-user`.

## Step 6: Retire the bastion

You don't need it any more.

1. In the EC2 console, select `{{ns}}-bastion`, choose **Instance state**, then **Terminate (delete) instance**, and confirm.
2. When its state is **Terminated**, choose **Security Groups**, select `{{ns}}-bastion-sg`, then **Actions**, **Delete security groups**, and confirm.
3. Open your SSH config (as at the end of Lab 4.5) and delete the `Host bastion` and `Host 10.0.*` entries.

Keep your key pair. Your public servers still use it.

<div class="callout break"><b>Session Manager still needs a way out.</b> If you delete the NAT gateway, the agent can't reach Systems Manager, and the server drops to <b>Not connected</b>. It doesn't go through the S3 endpoint, because Systems Manager isn't S3. Companies that don't want a NAT gateway add <b>interface endpoints</b> for Systems Manager instead (the paid kind of endpoint from Lab 5.2), which keeps the traffic inside the VPC. Your server is still there, still running, and you'll get back in as soon as it has a way out.</div>

## End of Phase 5

Your private server can now:

- Download updates, through the S3 endpoint, for free.
- Reach the rest of the internet, through the NAT gateway, without being reachable from it.
- Be managed from the console, with no keys and no inbound rules.

That's a common way to run private servers in AWS. But everything is still in one Availability Zone: one subnet, one NAT gateway, one server. If `eu-west-1a` has a problem, all of it goes down. In Phase 6, you'll spread it out.

## Keep or delete

The NAT gateway is the expensive part, so delete it now:

1. In the VPC console, choose **NAT gateways**, select `{{ns}}-nat`, then **Actions**, **Delete NAT gateway**, type `delete` and confirm.
2. When its state is **Deleted**, choose **Elastic IPs**, select its address, then **Actions**, **Release Elastic IP addresses**.

Keep everything else for Phase 6: your VPC, subnets, route tables, the S3 endpoint, `{{ns}}-ssm-role`, and your AMI. Stop `{{ns}}-app-1` to save money: **Instance state**, **Stop instance**. The broken `0.0.0.0/0` route in `{{ns}}-private-rt` is fine to leave; you'll deal with it in Phase 6.

## Summary

- Session Manager gives you a terminal on a server from the console, with no SSH key and no open ports.
- The SSM Agent connects out over HTTPS, so the server needs a way out and an IAM role with `AmazonSSMManagedInstanceCore`.
- "Unable to acquire credentials" means the role is missing; "Not connected" with a role usually means no way out.
- Every session is recorded, so you can see who connected and when.
- With Session Manager, you don't need a bastion.
