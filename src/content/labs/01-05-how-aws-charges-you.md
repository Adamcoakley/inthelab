---
phase: 1
order: 5
title: How AWS charges you
type: concept
time: ~20 min
cost: Free
buildsOn: Lab 1.4
summary: What costs money in AWS, how to track your spending, and how Phase 0 concepts map to AWS services.
docs:
  - title: "Identify AWS resources with Amazon Resource Names (ARNs)"
    url: https://docs.aws.amazon.com/IAM/latest/UserGuide/reference-arns.html
  - title: "Tagging AWS resources"
    url: https://docs.aws.amazon.com/en_us/general/latest/gr/aws_tagging.html
draft: false
questions:
  - q: "You <b>stop</b> an EC2 server. What do you still pay for?"
    options:
      - "Nothing at all"
      - "The server's running time"
      - "Its disk, which still exists"
      - "Double, as a penalty"
    correct: 2
    hint: "Stopping turns the computer off. Does its storage disappear?"
    explain: "A stopped server doesn't charge for compute time, but its disk still exists and storage is still billed."

  - q: "Your budget email arrives, but you're sure you deleted everything. Where should you look first?"
    options:
      - "In the IAM users list"
      - "In other Regions, and on the Bills page"
      - "In the root user's password settings"
      - "Nowhere, budget emails are often wrong"
    correct: 1
    hint: "Most things in AWS live in one Region."
    explain: "The Bills page shows which services and Regions are costing money. A forgotten resource may be in a Region you weren't looking at."

  - q: "Which of these keeps costing money even when nobody is using it?"
    options:
      - "An IAM user"
      - "A security group"
      - "A public IPv4 address"
      - "A tag"
    correct: 2
    hint: "Look at the types of charge at the top of the lab."
    explain: "AWS charges for public IPv4 addresses by the hour, whether or not they're being used. IAM users, security groups and tags are free."
---

**What you'll learn:** What AWS charges for, what still costs money when idle, how to check your spending, and the AWS names for the Phase 0 concepts.

---

## What AWS charges for

Most AWS pricing is based on usage: how long something runs, how much you store, or how much data you send.

That's what makes it flexible: you only pay for what you use. It also means a resource you forget about can keep costing money until you delete it.

- **Running time:** servers are charged while they're running. Some services, like load balancers and NAT gateways, are charged for every hour they exist, busy or not. You'll meet both later in the course, and the labs will tell you when one starts costing money.
- **Storage:** disks, snapshots and files are charged based on how much storage you use. Disks are charged for their allocated size, even if they're mostly empty.
- **Data out:** data sent from AWS to the internet can be charged per GB. Incoming data is generally free.
- **Public IPv4 addresses:** charged by the hour for each one, even if it isn't being used.

Plenty of things are free, including IAM users, groups and policies, VPCs, subnets, route tables and security groups.

## Stop vs terminate

These are charged differently:

- **Stop a server:** it's turned off. You aren't charged for compute time, but its disk still exists and is still billed.
- **Terminate a server:** the server is deleted permanently. Its main disk is normally deleted with it.

Other services mostly just say **delete**. A lab that leaves something running ends by telling you what to stop, what to delete and what to keep.

## Checking your spending

Search for **Billing and Cost Management** and open it.

The **Home** page gives you a quick view of your AWS spending. This is a useful place to check whether anything you’ve created is starting to cost money.

<figure class="screenshot">
  <img
    src="/images/labs/01-05/billing-home.png"
    alt="The Billing and Cost Management home page. Cost summary shows the cost so far this month and a forecast. Cost breakdown shows a bar for each month, split by AWS service."
  />
</figure>

## What this course costs

Nothing here needs more than your Free plan credits, as long as you clean up. Roughly, in Ireland:

| What | About | First used |
|---|---|---|
| A small server (`t3.micro`) with a public IP | $0.02 an hour | Phase 3 |
| A NAT gateway | $0.05 an hour | Phase 5 |
| A load balancer | $0.03 an hour | Phase 6 |
| A small database | $0.02 an hour | Phase 7 |

An evening on any of these costs well under a dollar. Left running for a month, the same load balancer, database and NAT gateway would come to about $80. **Forgetting is what costs money, not learning.** Every lab shows its cost before you start, and says what to switch off at the end.

Lost track of what's running? The [clean-up checklist](/reference#clean-up) lists everything the course creates, in the order to delete it.

## Names and tags

Everything you create in this course has a name that starts with `{{ns}}-`, like `{{ns}}-vpc` or `{{ns}}-web-1`. That makes it easy to tell what came from the course. To find it all again, type `{{ns}}-` into the search box above any list in the console.

AWS resources can have tags: simple key-value labels that help you organise and identify them.

For example: `project = inthelab`

Companies use tags to track costs by project or team.

## IDs and ARNs

AWS resources are given identifiers so AWS can tell them apart.

An **ID** is usually a shorter identifier for a resource. For example:

- EC2 instance: `i-0a1b2c3d4e5f67890`
- VPC: `vpc-0a1b2c3d`

These IDs are unique within the AWS account, Region or service where the resource exists.

An **ARN** stands for Amazon Resource Name. It is the full identifier AWS uses to uniquely identify a resource across AWS.

You saw one in the last lab:

```text
arn:aws:iam::123456789012:user/admin
```

It contains several pieces:

- `arn:aws` → tells us this is an AWS resource
- `iam` → the service
- `123456789012` → the AWS account ID
- `user/admin` → the resource itself

A regional resource includes its Region. For example, an EC2 instance in Ireland might have an ARN like:

```text
arn:aws:ec2:eu-west-1:123456789012:instance/i-0a1b2c3d4e5f67890
```

You'll mostly come across ARNs in permissions, policies and error messages.

## Phase 0 concepts in AWS

Most of the networking ideas you learned in Phase 0 have an AWS equivalent.

You already know what the pieces do. From here on, you’ll start learning the AWS names for them and building them yourself.

<div class="diagram">
  <img
    src="/images/labs/01-05/phase-0-to-aws.svg"
    alt="Phase 0 concepts vs what AWS calls it"
    style="width:100%;height:auto;display:block;margin:0;border:0;border-radius:0;box-shadow:none;position:relative;z-index:1;"
  />
</div>

## Cleaning up after labs

Labs that create paid resources end with a cleanup step.

Each time:

1. Delete what the lab tells you to.
2. Make sure you're in the right Region.
3. Check Billing later and look into anything unexpected.

In Phase 2, you'll start building these pieces yourself in AWS.