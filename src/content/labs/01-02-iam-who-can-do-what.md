---
phase: 1
order: 2
title: IAM users and permissions
type: lab
time: ~40 min
cost: Free
buildsOn: Lab 1.1
summary: How AWS decides what each user is allowed to do, and creating the admin user you'll use from now on.
docs:
  - title: "Policies and permissions in IAM"
    url: https://docs.aws.amazon.com/IAM/latest/UserGuide/access_policies.html
  - title: "Security best practices in IAM"
    url: https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html
draft: false
questions:
  - q: "In IAM, what is a <b>policy</b>?"
    options:
      - "A password rule for users"
      - "A list of allowed actions"
      - "A group of users"
      - "A backup of your account"
    correct: 1
    hint: "It's the list IAM checks every request against."
    explain: "A policy is a document of rules: which actions are allowed on which resources. You attach policies to users, groups or roles."

  - q: "Your <code>readonly-user</code> tries to create a user group and gets <code>AccessDenied</code>. Why?"
    options:
      - "The IAM service is down"
      - "Read-only users must use the CLI"
      - "No policy allows that action"
      - "Only the root user can create groups"
    correct: 2
    hint: "Like a firewall: if no rule allows it, the answer is no."
    explain: "IAM denies everything unless a policy allows it. ReadOnlyAccess allows looking, not creating, so the request is refused."

  - q: "You add a new teammate to the <b>admins</b> group. What can they do?"
    options:
      - "Nothing until you attach policies to them directly"
      - "Everything the admins group's policies allow"
      - "Only what the root user allows each time"
      - "Only read things for the first week"
    correct: 1
    hint: "Permissions attached to a group apply to everyone in it."
    explain: "Users get the permissions of every group they're in. That's why groups are useful: set permissions once, then just add or remove people."
---

**What you'll do:** Learn how IAM permissions work, create an admin user for everyday use, and test what happens when a user doesn't have permission.

---

## How AWS checks permissions

Everything you do in AWS, like launching a server or viewing a bill, is sent to AWS as a **request**. Before a request runs, AWS checks who sent it and whether they're allowed to do it.

That check is done by **IAM** (Identity and Access Management).

<div class="diagram">
  <img
    src="/images/labs/01-02/iam-decision.svg"
    alt="A person asks to create a user group. IAM checks whether any of their policies allow it. If yes, the group is created. If no, the request fails with AccessDenied."
    style="width:100%;height:auto;display:block;margin:0;border:0;border-radius:0;box-shadow:none;position:relative;z-index:1;"
  />
  <div class="dcap">if no policy allows the action, it's denied</div>
</div>

## Users, groups, policies and roles

- **User:** a login for one person, with a password and ideally MFA.
- **Group:** a set of users. Permissions attached to a group apply to everyone in it.
- **Policy:** a document that lists what's allowed. You attach it to a user, group or role.
- **Role:** permissions that can be used temporarily, with no password. Mostly used by AWS services, e.g. a server that needs to read files.

<div class="diagram">
  <img
    src="/images/labs/01-02/users-groups-policies.svg"
    alt="Users belong to groups, and groups have policies attached. Below, an EC2 server borrows a role, which has a policy that lets it read one S3 bucket."
    style="width:100%;height:auto;display:block;margin:0;border:0;border-radius:0;box-shadow:none;position:relative;z-index:1;"
  />
  <div class="dcap">users get permissions through groups; services use roles</div>
</div>

## What a policy looks like

Policies are written in JSON. Here's a short example:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": "s3:ListAllMyBuckets",
      "Resource": "*"
    }
  ]
}
```

You don't need to write these yet. The three parts that matter are:

- **Effect:** allow or deny
- **Action:** what can be done, written as `service:action`
- **Resource:** which things it applies to (`*` means all of them)

So this policy allows listing S3 buckets, and nothing else. (**S3** is AWS's file storage service. Files are kept in containers called **buckets**. You'll use it later in the course.)

AWS also provides ready-made policies, called **AWS managed policies**, like `AdministratorAccess` and `ReadOnlyAccess`. You'll use those in this lab.

## Step 1: Open IAM

Sign in as the root user. Search for **IAM** in the console search bar and open it.

The Region selector in the top-right corner shows **Global**, because IAM isn't tied to a Region. Lab 1.3 explains Regions.

<figure class="screenshot">
  <img
    src="/images/labs/01-02/iam-dashboard.png"
    alt="The IAM dashboard, with a menu on the left that includes IAM users and IAM user groups."
  />
</figure>

## Step 2: Create an admins group

In the left menu, choose **IAM user groups**, then **Create group**.

Fill in:
- **Group name:** `admins`
- **Attach permissions policies:** search for and tick `AdministratorAccess`


<figure class="screenshot">
  <img
    src="/images/labs/01-02/group-details.png"
    alt="The Create user group form: the group is named admins, and the AdministratorAccess policy is ticked."
  />
</figure>

<div class="callout why"><b>Why full admin access?</b> It's your own account and you'll be creating everything in it, so admin access is reasonable here. Least privilege matters more when giving access to other people or to servers, which comes later.</div>

## Step 3: Create your everyday user

In the left menu, choose **IAM users**, then **Create user**.

- **User name:** `admin`
- Tick **Provide user access to the AWS Management Console**
- Choose **Custom password** and type one
- Untick **Users must create a new password at next sign-in**. You've just chosen this one yourself

<figure class="screenshot">
  <img
    src="/images/labs/01-02/create-user.png"
    alt="The User details form: the user name is admin, console access is ticked, and Custom password is chosen."
  />
</figure>

Then choose **Next**. On the permissions page, choose **Add user to group** and tick `admins`. Choose **Next**, then **Create user**.

## Step 4: Save your sign-in link

On the final page, AWS shows a **console sign-in URL** for your account. It looks like `https://123456789012.signin.aws.amazon.com/console`. Save it as a bookmark.

<figure class="screenshot">
  <img
    src="/images/labs/01-02/sign-in-details.png"
    alt="The Console sign-in details: the sign-in URL, the user name admin, and the hidden password."
  />
</figure>

## Step 5: Switch to your new user

Sign out of the root user. Open your sign-in link and sign in as `admin`.

Add MFA to this user as well: open the account menu in the top-right corner, choose **Security credentials**, and assign an MFA device, the same way you did for root.

<div class="callout why"><b>Why an IAM user, when AWS recommends something else?</b> AWS's advice for companies is to give people access through <b>IAM Identity Center</b>, which signs them in with short-lived credentials that expire on their own. That's the right setup when many people share many accounts. For one person learning in one account, an IAM user with MFA is simpler and still safe, as long as you never create access keys for it. You'll see why access keys are risky in Lab 3.9.<br><br><b>So don't turn on Identity Center here.</b> It can set up AWS Organizations for you, and that moves a Free plan account to the Paid plan straight away.</div>

<div class="callout break">
<b>Use this user from now on.</b> Only sign in as root for the few tasks that require it, like closing the account.</div>

## Step 6: Test a user without permission

Using the same steps as before:

1. Create a group called `read-only` and attach the `ReadOnlyAccess` policy.
2. Create a user called `readonly-user`. Tick **Provide user access to the AWS Management Console**, set a custom password, untick the box about a new password again, and add the user to the `read-only` group.

## Step 7: Try to create something

1. Go to your sign-in link, and sign in as `readonly-user`.
2. Open IAM. You can see users and groups, because reading is allowed.
3. Choose **IAM user groups**, then **Create group**. Enter any name and choose **Create user group**.

<figure class="screenshot">
  <img
    src="/images/labs/01-02/access-denied.png"
    alt="A red error: readonly-user is not authorized to perform iam:CreateGroup, because no policy allows it."
  />
</figure>

Read the error message. It tells you:

- **who** asked: `readonly-user`
- **what** they tried: `iam:CreateGroup`
- **why** it failed: no policy allows it

You'll see errors like this again during the course. They always tell you which user and which action were involved, which makes them quick to fix.

## Step 8: Clean up

Sign out of `readonly-user`, and sign back in as `admin`. In IAM, choose **IAM users**, tick `readonly-user`, and choose **Delete**.

You only needed this user to see the error. Unused logins are a security risk, even read-only ones, so delete them when you're done. Then choose **IAM user groups**, and delete the empty `read-only` group too.

## Summary

- IAM checks every request, and denies anything no policy allows.
- You have an `admin` user with MFA, in an `admins` group.
- You'll use this user from now on instead of root.
