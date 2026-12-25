---
phase: 1
order: 1
title: Create your AWS account
type: lab
time: ~30 min
cost: Free
summary: Create an AWS account, secure the root user, and set up a budget alert.
docs:
  - title: "Choosing an AWS Free Tier plan"
    url: https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/free-tier-plans.html
  - title: "Multi-factor authentication for the AWS account root user"
    url: https://docs.aws.amazon.com/IAM/latest/UserGuide/enable-mfa-for-root.html
  - title: "Creating a cost budget"
    url: https://docs.aws.amazon.com/cost-management/latest/userguide/create-cost-budget.html
  - title: "Compare sign-up options"
    url: https://docs.aws.amazon.com/accounts/latest/reference/sign-up-for-aws.html
draft: false
questions:
  - q: "What is the <b>root user</b>?"
    options:
      - "Any user with admin permissions"
      - "The login that created the account"
      - "A user that only AWS staff can access"
      - "The first server you launch"
    correct: 1
    hint: "Think about the very first email and password you used."
    explain: "The root user is the email and password you signed up with. It owns the account and can do everything, including closing it, so you protect it with MFA and barely use it."

  - q: "Someone steals your root password, but MFA is turned on. Why can't they sign in?"
    options:
      - "AWS blocks every login from a new country"
      - "They also need the second factor, which only you have"
      - "Root passwords expire every day"
      - "The budget alert stops them"
    correct: 1
    hint: "MFA means something you know plus something you have."
    explain: "A password is only half of the sign-in. Without your passkey, phone app or security key, the stolen password on its own is useless."

  - q: "You set a $5 monthly budget, then forget a server that costs $0.02 an hour. What happens?"
    options:
      - "AWS turns the server off automatically"
      - "Nothing, budgets only work on the Paid plan"
      - "You get an email as your spending gets close to $5"
      - "The account closes immediately"
    correct: 2
    hint: "A budget sends alerts. Does it change anything in your account?"
    explain: "$0.02 an hour is about $0.50 a day, so the email comes after about eight days, when you pass 80% of $5. The budget doesn't stop or delete anything, so you still need to turn the server off yourself."
---

**What you'll do:** Create an AWS account, add MFA to the root user, and set up a budget alert.

---

## Your AWS account

Everything you create in this course will live inside your AWS account. Any AWS usage is tied to that account, which also has its own 12-digit account ID, like `123456789012`.

## Already have an AWS account?

The Free plan and its credits are only for people who are new to AWS. If you have an account, or had one before, you can still do every lab, but **your card is charged for what you use**. Most labs cost a few cents if you clean up.

- **Check your plan:** open **Billing and Cost Management** in the console. The home page shows whether you're on the Free plan, and how many credits you have left.
- **Never use an account that belongs to your work.** You'll break things on purpose here, and somebody else would be paying for it.
- **Start at Step 4.** Don't skip the budget in Step 6. It matters more when the money is real.

## The root user

When you create an AWS account, you also create the root user. It's the email address and password you signed up with.

The root user has full access to everything in the account, and its access can't be limited. If someone gets hold of it, they control the account. For that reason, AWS recommends only using it for the few tasks that require it, such as:

- changing the account name, email address or root password
- changing your support plan
- closing the account

For everything else, you'll use an IAM user. An IAM user is a separate login that only has the permissions you give it. You'll create one in the next lab.


## Step 1: Sign up

AWS has two kinds of sign-up, and it matters which one you pick:

- **Sign up for AWS (new):** you use a login you already have, like Google or GitHub, or an email address and a password, and AWS sets most things up for you. There's no root user, and you can't create IAM users who sign in to the console. The next lab wouldn't work.
- **Sign up for AWS (advanced):** the standard AWS account, where you set everything up yourself. That's what companies use, and what this course teaches.

The surest way to the right one is AWS's own page, [Sign up for AWS (advanced)](https://docs.aws.amazon.com/accounts/latest/reference/getting-started.html). Under **Step 1: Create your account**, open the **Sign up for AWS** link.

<div class="callout break"><b>Check before you type anything.</b> The advanced page asks for a <b>Root user email address</b> and an <b>AWS account name</b>, like the picture below. If you see buttons like "Continue with Google", or a box for an email address and nothing about a root user, you're on the other one. Go back and use the link above.</div>

Enter your email address and an account name. AWS emails you a code to check the address is yours, then asks you to choose a password.

<figure class="screenshot">
  <img
    src="/images/labs/01-01/signup-start.png"
    alt="AWS sign-up page showing the root user email address and AWS account name fields."
  />
</figure>

<div class="callout why"><b>Already finished the wrong sign-up?</b> <a href="https://docs.aws.amazon.com/accounts/latest/reference/close-account-new-experience.html">Close that account</a>, then use the advanced sign-up. AWS only gives the Free plan to new customers, so if you aren't offered it the second time, read <a href="#already-have-an-aws-account">Already have an AWS account?</a> before you go on.</div>

## Step 2: Choose the Free plan

AWS asks you to pick a plan.

- **Free plan:** you get $100 of credits straight away, and can earn up to $100 more by trying out AWS services. You can't be charged anything. The plan ends after six months or when the credits run out, whichever comes first.
- **Paid plan:** the same credits, but once they're used up, your card is billed.

Choose the **Free plan**. If you make a mistake, it costs credits rather than money.

<div class="callout why"><b>What happens after six months?</b> A Free plan account closes when the plan ends. AWS keeps it for 90 days, and you can reopen it by upgrading to the Paid plan. Everything in the main path of this course is built to run on the Free plan. The one thing you'd have to pay real money for is a domain name, and Phase 8 shows you how to do without one.</div>

<figure class="screenshot">
  <img
    src="/images/labs/01-01/choose-plan.png"
    alt="The Choose your account plan page, with the Free plan on the left and the Paid plan on the right."
  />
</figure>

<div class="callout break"><b>Two things to leave switched off.</b> Don't turn on <b>AWS Organizations</b> or <b>IAM Identity Center</b> in this account, even if AWS suggests it. Creating an organization moves you to the Paid plan straight away, and then your card can be charged. No lab in this course needs either of them.</div>

## Step 3: Finish verification

AWS asks for contact details, a payment card and a phone number for verification. On the Free plan, the card is only used to check who you are. For the support plan, choose **Basic support** (free).

Activation usually takes a few minutes.

<figure class="screenshot">
  <img
    src="/images/labs/01-01/support-plan.png"
    alt="The support plan page, where Basic support is free and Business support is paid."
  />
</figure>

## Step 4: Sign in as the root user

Go to the [AWS sign-in page](https://console.aws.amazon.com/) and sign in as the root user, with the email address and password you just chose.

AWS has two versions of this page. One asks you to choose **Root user** first. The newer one starts with a box for your email address. Either way, don't choose the option for an **IAM user**: you'll make one of those in the next lab.

This is the **AWS Management Console**, the website you use to manage your account. Lab 1.3 covers it properly.

<figure class="screenshot">
  <img
    src="/images/labs/01-01/root-sign-in.png"
    alt="The AWS sign-in page for the root user, asking for the account's email address."
  />
</figure>

## Step 5: Protect the root user with MFA

**MFA** (multi-factor authentication) means signing in needs your password plus a second check, like a code from your phone. A leaked password alone isn't enough to get in.

Open the account menu in the top-right corner and choose **Security credentials**. Under **Multi-factor authentication (MFA)**, choose **Assign MFA device**.

You can pick:

- **Passkey or security key:** your phone, fingerprint reader or a physical key. The easiest and most secure option.
- **Authenticator app:** e.g. Google Authenticator or Microsoft Authenticator, which shows a 6-digit code that changes every 30 seconds.

Follow the prompts, then sign out and back in to test it. AWS requires MFA on the root user anyway.

<figure class="screenshot">
  <img
    src="/images/labs/01-01/root-mfa.png"
    alt="The root user's Security credentials page, with the button to assign an MFA device."
  />
</figure>

## Step 6: Set up a budget alert

A **budget** emails you when your spending gets close to an amount you set. Set one up before you create anything.

<div class="diagram">
  <img
    src="/images/labs/01-01/budget-alert.svg"
    alt="A spending line rising over a month towards a dashed $5 budget line. Just before it gets there, AWS sends an email."
    style="width:100%;height:auto;display:block;margin:0;border:0;border-radius:0;box-shadow:none;position:relative;z-index:1;"
  />
  <div class="dcap">you get an email when spending gets close to the budget</div>
</div>

There's a catch. AWS takes your credits off your spending before the budget looks at it. While credits are paying for everything, an ordinary budget sees $0 and never emails you. So you'll tell this one to ignore credits, and count what you really use.

1. Search for **Budgets** in the console search bar and open it. Choose **Create budget**.
2. Choose **Customize (advanced)**, then **Cost budget**, then **Next**.
3. **Budget name:** `monthly-budget`
4. **Period:** **Monthly**. Leave it as a **Recurring budget**, with a **Fixed** amount.
5. **Budgeted amount:** `5` (that's $5). The labs cost less than that in most months, so an email means something was left running.
6. Under **Budget scope**, choose **Filter specific AWS cost dimensions**, then **Add filter**. Set **Dimension** to **Charge type**, change **Includes** to **Excludes**, and tick **Credit** under **Values**. Then choose **Apply filter**. This is the step that makes the budget ignore your credits.
7. Choose **Next**, then **Add an alert threshold**. Set it to `80` **% of budgeted amount**, and leave it on **Actual**.
8. **Email recipients:** your email address.
9. Choose **Next** until you reach the last page, then **Create budget**.

<figure class="screenshot">
  <img
    src="/images/labs/01-01/budget-filter.png"
    alt="The Budget scope section: Filter specific AWS cost dimensions is chosen, the dimension is Charge type, set to Excludes, with the value Credit, and the Apply filter button."
  />
  <figcaption>Step 6, just before you choose <b>Apply filter</b></figcaption>
</figure>

**One more step:** AWS sends you an email to check the address is yours. Open the link in it within 12 hours, while you're signed in. Until you do, the budget can't email you.

<div class="callout why"><b>A budget only sends alerts.</b> It doesn't stop or delete anything. If you get the email, you need to find what's running and turn it off.</div>

On the Free plan you have a backup too: AWS emails you when half, a quarter and a tenth of your credits are left.

## Step 7: Enable IAM access to billing

This setting lets IAM users you create in the future view billing information, as long as their permissions allow it.

1. Open the account menu in the top-right corner and choose **Account**.
2. Scroll down to **IAM user and role access to Billing information** and choose **Edit**.
3. Tick **Activate IAM Access**, then choose **Update**.

<figure class="screenshot">
  <img
    src="/images/labs/01-01/billing-info.png"
    alt="The Account page: IAM user and role access to Billing information is Deactivated, with an Edit button beside it."
  />
</figure>

## Step 8: Find your account ID

Open the account menu in the top-right corner. Your account ID is shown there with a copy button. Save it somewhere, as you'll need it in the next lab.

## Summary

- You have an AWS account and know its account ID.
- The root user is protected with MFA.
- A budget will email you if something is left running, even while credits are paying for it.

Next, you'll create an IAM user for everyday use, so you can stop using the root user.
