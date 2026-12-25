---
phase: 10
order: 1
title: Write it down once
type: lab
time: ~40 min
cost: Free
costNote: "A VPC, subnets and route tables cost nothing, and neither does CloudFormation."
buildsOn: Lab 9.4
summary: Describe a network in a text file, let CloudFormation build it, watch it fail and clean up after itself, then build a whole VPC in under a minute.
docs:
  - title: "What is AWS CloudFormation?"
    url: https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/Welcome.html
  - title: "CloudFormation template sections"
    url: https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/template-anatomy.html
  - title: "Ref"
    url: https://docs.aws.amazon.com/AWSCloudFormation/latest/TemplateReference/intrinsic-function-reference-ref.html
  - title: "Choose how to handle failures when provisioning resources"
    url: https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/stack-failure-options.html
draft: false
questions:
  - q: "What's the difference between a <b>template</b> and a <b>stack</b>?"
    options:
      - "A template is for networks and a stack is for servers"
      - "A template is the file; a stack is what was built from it"
      - "A stack is a list of templates"
      - "They're the same thing"
    correct: 1
    hint: "You can use one template many times."
    explain: "The template is the description. Each time you give it to CloudFormation you get a stack: a set of real resources that are created, changed and deleted together."

  - q: "Your stack says <b>ROLLBACK_COMPLETE</b>. What happened?"
    options:
      - "Everything was created successfully"
      - "A step failed, so it was all undone"
      - "Someone deleted the stack"
      - "It ran out of time and is still going"
    correct: 1
    hint: "Look for the first CREATE_FAILED in the events."
    explain: "When one resource can't be created, CloudFormation removes the others, so you're not left with half a network. The stack is now an empty record of what went wrong: delete it and try again."

  - q: "In the template, the subnet comes <i>before</i> the VPC it belongs to. What will CloudFormation do?"
    options:
      - "Fail, because the VPC doesn't exist yet"
      - "Create the subnet without a VPC"
      - "Create the VPC first anyway"
      - "Ask you which to create first"
    correct: 2
    hint: "What does !Ref Vpc tell CloudFormation?"
    explain: "The order in the file doesn't matter. The subnet uses !Ref Vpc, so CloudFormation knows it needs the VPC first. Things that don't depend on each other are created at the same time."
---

**What you'll do:** Describe a network in a text file and have AWS build it. It'll go wrong the first time, and you'll see what happens then.

---

## You've built this before

Think about how many times you've created the load balancer. Or the NAT gateway, with its route. Each time you clicked through the same pages, and tried to choose the same options.

That has three problems:

- **It's slow.** Rebuilding everything from Phase 2 to Phase 7 by hand would take you an evening.
- **It's never quite the same.** Miss one tick box, and this copy behaves differently from the last one.
- **Nobody can check it.** The only record of what you built is what's there now.

**Infrastructure as code** means writing down what you want in a file, and having a tool build it. The file can be read, checked by someone else, kept in version history, and used again. You'll find it almost anywhere that more than one person looks after AWS.

**AWS CloudFormation** is AWS's tool for it:

- A **template** is the text file. It says what should exist.
- A **stack** is what CloudFormation builds from it: real resources, created, changed and deleted together.

<div class="diagram">
  <img
    src="/images/labs/10-01/template-to-stack.svg"
    alt="A template describes a VPC and its subnets. CloudFormation reads it and builds a stack of real resources. The same template can build a second stack that's identical."
    style="width:100%;height:auto;display:block;margin:0;border:0;border-radius:0;box-shadow:none;position:relative;z-index:1;"
  />
  <div class="dcap">one file, as many identical copies as you need</div>
</div>

You say **what** you want, not how to get it. You don't write "create a VPC, then wait, then create a subnet". You write "there's a VPC, and a subnet in it", and CloudFormation works out the steps.

## Step 1: Read a template

Templates are written in **YAML**, a format for settings that uses indentation to show what belongs to what. Use spaces, not tabs, and line things up carefully: two spaces in the wrong place is the most common mistake.

Save this as `first.yaml` on your computer, or [download it](/files/first.yaml):

```yaml
Parameters:
  Prefix:
    Type: String

Resources:
  Vpc:
    Type: AWS::EC2::VPC
    Properties:
      CidrBlock: 10.1.0.0/16
      Tags:
        - Key: Name
          Value: !Sub "${Prefix}-cfn-vpc"

  PublicA:
    Type: AWS::EC2::Subnet
    Properties:
      VpcId: !Ref Vpc
      CidrBlock: 10.0.1.0/24
      Tags:
        - Key: Name
          Value: !Sub "${Prefix}-cfn-public-a"
```

You know what all of this builds. Only the way it's written is new:

- **Resources** is the list of things to create. It's the only section a template must have.
- `Vpc` and `PublicA` are names you choose. They're only used inside the template. CloudFormation calls them **logical IDs**.
- **Type** says what kind of thing it is.
- **Properties** are the settings, the same ones you filled in on the console form.
- `!Ref Vpc` means "the ID of the thing called `Vpc`". You can't write the real ID, because it doesn't exist yet.
- **Parameters** are questions CloudFormation asks when you create the stack. `!Sub "${Prefix}-cfn-vpc"` puts your answer into the text.

The names have `cfn` in them, short for CloudFormation, so you can tell them apart from the ones you made by hand. The VPC uses `10.1.0.0/16` for the same reason.

<div class="callout break"><b>Look closely.</b> There's a mistake in this template. It breaks a rule you met in Phase 2. Can you see it? Don't fix it yet.</div>

## Step 2: Create a stack

1. Open **CloudFormation**, and choose **Create stack**. If it offers a choice, pick **With new resources (standard)**.
2. Leave **Choose an existing template**. Under **Template source**, choose **Upload a template file**, then **Choose file**, and pick `first.yaml`.

<figure class="screenshot">
  <img
    src="/images/labs/10-01/upload.png"
    alt="Creating a stack: Upload a template file is selected, with the Choose file button below it."
  />
</figure>

3. Choose **Next**. **Stack name:** `{{ns}}-first`. **Prefix:** `{{ns}}`
4. Choose **Next**, leave the options, choose **Next** again, then **Submit**.

The **Events** tab shows what CloudFormation is doing. Choose the refresh button to see new rows. The newest is at the top, so read it from the bottom up.

## Step 3: It fails

<figure class="screenshot">
  <img
    src="/images/labs/10-01/failed.png"
    alt="The stack's events: the VPC is created, the subnet PublicA fails with The CIDR 10.0.1.0/24 is invalid, then the VPC is deleted and the stack ends in ROLLBACK_COMPLETE."
  />
</figure>

From the bottom:

1. The VPC was created. `CREATE_COMPLETE`.
2. `PublicA` **failed**, marked **Likely root cause**: `The CIDR '10.0.1.0/24' is invalid.`
3. CloudFormation started a **rollback**. It deleted the VPC it had just made.
4. The stack finished as **ROLLBACK_COMPLETE**.

The VPC is `10.1.0.0/16`, and the subnet is `10.0.1.0/24`. A subnet's range has to be inside its VPC's range, and this one isn't. It's the same mistake you tried on purpose in Lab 2.2.

The rollback is the part worth noticing. By hand, a failure halfway leaves you with half a network, and you have to remember what to delete. CloudFormation puts things back to how they were. You get everything, or nothing.

<div class="callout why"><b>When a stack fails,</b> there are often several red rows. Look for the first <code>CREATE_FAILED</code>, the one lowest down. The others are usually things that were stopped because of it. The <b>View root cause</b> button takes you there.</div>

## Step 4: Fix it

A stack in `ROLLBACK_COMPLETE` is only a record of what went wrong. It can't be updated.

1. Choose **Delete stack**, and confirm.
2. In your file, change the subnet's `CidrBlock` to `10.1.1.0/24`, and save it.
3. Create the stack again, as in Step 2.

This time it ends in **CREATE_COMPLETE**. Look in the VPC console: `{{ns}}-cfn-vpc` is there, with its subnet.

Now delete the stack. Refresh the VPC console: both are gone. You didn't have to remember what was in it, or what order to delete it in.

## Step 5: A whole network

[Download `network.yaml`](/files/network.yaml) and open it. It's longer, but there's nothing in it you haven't built:

- A VPC, and four subnets: two public and two private, in two zones.
- An internet gateway, attached to the VPC.
- A public route table with a route to `0.0.0.0/0`, and two **associations** that connect it to the public subnets.

Three things are new:

- `!Select [0, !GetAZs ""]` means "the first Availability Zone in this Region". It's better than writing `eu-west-1a`, because the template then works in any Region.
- `DependsOn: AttachGateway` tells CloudFormation to wait. The route needs the gateway to be attached, and nothing else in the template says so.
- **Outputs** are values the stack gives back, such as the VPC's ID. `Export` lets other stacks use them. You'll do that in the next lab.

Create a stack from it. **Stack name:** `{{ns}}-network`. **Prefix:** `{{ns}}`

When it says **CREATE_COMPLETE**, open the **Resources** tab:

<figure class="screenshot">
  <img
    src="/images/labs/10-01/resources.png"
    alt="The Resources tab of the network stack: eleven resources, all CREATE_COMPLETE."
  />
</figure>

Eleven resources. When we ran it, it took 35 seconds. It's what you built across Labs 2.1 to 6.1, and if you create it again tomorrow, it'll be exactly the same.

Choose the links in the **Physical ID** column to see each one in its own console. They're ordinary resources. CloudFormation built them, but they work the same as the ones you made by hand.

## Keep or delete

Keep the `{{ns}}-network` stack for the next lab. It's free. Make sure `{{ns}}-first` is deleted.

## Summary

- A **template** is a text file that says what should exist. A **stack** is the real resources built from it.
- `!Ref` points at another resource in the template. CloudFormation uses it to work out the order.
- If something fails, the whole stack is rolled back. Look for the first `CREATE_FAILED`.
- Deleting a stack deletes everything in it.
