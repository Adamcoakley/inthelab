---
phase: 7
order: 1
title: A recipe for a server
type: lab
time: ~15 min
cost: Free
buildsOn: Lab 6.4
summary: Write down everything you choose when you launch an app server as a launch template, so AWS can launch identical servers without you.
docs:
  - title: "Store instance launch parameters in Amazon EC2 launch templates"
    url: https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ec2-launch-templates.html
  - title: "Create a launch template for an Auto Scaling group"
    url: https://docs.aws.amazon.com/autoscaling/ec2/userguide/create-launch-template.html
draft: false
questions:
  - q: "What's the difference between your AMI and your launch template?"
    options:
      - "They're the same thing"
      - "The AMI is the disk; the template is how to launch it"
      - "The launch template is a newer kind of AMI"
      - "The AMI includes the security group"
    correct: 1
    hint: "Think about the launch form in Lab 6.2. Which choices came from the AMI?"
    explain: "The AMI is a copy of a disk: the operating system and your app. The launch template records the rest of the launch form, and points at the AMI."

  - q: "Why leave the subnet out of the launch template?"
    options:
      - "Launch templates can't hold a subnet"
      - "So the group can spread servers over zones"
      - "Subnets are chosen by the AMI"
      - "It's cheaper"
    correct: 1
    hint: "If the template said {{ns}}-private-a, where would every server go?"
    explain: "If the subnet were in the template, every server would land in that one subnet and zone. Leaving it out lets the Auto Scaling group place servers in {{ns}}-private-a and {{ns}}-private-b."

  - q: "You need to change the instance type in your launch template. What happens?"
    options:
      - "You edit it in place, and running servers change"
      - "You make a new version; running servers don't change"
      - "You have to delete it and start again"
      - "AWS changes the AMI too"
    correct: 1
    hint: "Templates have version numbers."
    explain: "Launch templates can't be edited, only given new versions. Servers already running aren't touched; new ones use whichever version you tell the Auto Scaling group to use."
---

**What you'll do:** Turn the launch form you've filled in by hand three times into a **launch template**, so that AWS can launch app servers without you.

---

## The same form, every time

You've now launched app servers in Labs 4.3 and 6.2, and you'll want more. Each time, you made the same choices: your AMI, `t3.micro`, no key pair, `{{ns}}-app-sg`, `{{ns}}-ssm-role`. The only thing that changed was the subnet.

In this phase you'll hand that job to AWS: when a server breaks, or you need more, AWS launches one for you. To do that, it needs to know exactly what to launch.

## Launch templates

A **launch template** is a saved set of launch settings: the AMI, instance type, security groups, role and anything else on the launch form. It's the recipe; each server launched from it is identical.

In Lab 3.11 your AMI was the template for what's on the server's disk. A launch template covers the rest of the launch form:

- The **AMI** is what's on the disk: Amazon Linux, your updates and the hello app.
- The **launch template** is everything else, and points at the AMI.

<div class="diagram">
  <img
    src="/images/labs/07-01/template.svg"
    alt="A launch template holds the AMI (web-ami, with the app installed), the instance type t3.micro, the security group app-sg and the role ssm-role. It leaves out the subnet. Every server launched from it is the same."
    style="width:100%;height:auto;display:block;margin:0;border:0;border-radius:0;box-shadow:none;position:relative;z-index:1;"
  />
  <div class="dcap">one recipe, any number of identical servers</div>
</div>

Launch templates are free. You only pay for servers launched from them.

## Step 1: Create the launch template

1. In the EC2 console, under **Instances**, choose **Launch Templates**, then **Create launch template**.
2. **Launch template name:** `{{ns}}-app-lt`
3. **Template version description:** `hello app from web-ami`
4. Tick **Provide guidance to help me set up a template that I can use with EC2 Auto Scaling**. The form then marks the settings an Auto Scaling group needs.

<figure class="screenshot">
  <img
    src="/images/labs/07-01/template-name.png"
    alt="The launch template name {{ns}}-app-lt, a version description, and the Auto Scaling guidance box ticked."
  />
</figure>

5. **Application and OS Images:** choose **My AMIs**, then **Owned by me**, then `{{ns}}-web-ami` if it isn't already chosen.
6. **Instance type:** `t3.micro`
7. **Key pair:** **Don't include in launch template**. You connect with Session Manager.

Under **Network settings**:

8. **Subnet:** **Don't include in launch template**. The Auto Scaling group chooses the subnet, so it can spread servers across both zones.
9. **Firewall (security groups):** **Select existing security group**, then `{{ns}}-app-sg`.

<figure class="screenshot">
  <img
    src="/images/labs/07-01/template-network.png"
    alt="Network settings: subnet not included in the template, and {{ns}}-app-sg selected."
  />
</figure>

10. Open **Advanced details**. **IAM instance profile:** `{{ns}}-ssm-role`.
11. Leave everything else, and choose **Create launch template**.

## Step 2: Look at what you made

Choose **View launch templates**, select `{{ns}}-app-lt`, and look at the **Details** and **Versions** tabs.

<figure class="screenshot">
  <img
    src="/images/labs/07-01/template-details.png"
    alt="The launch template's details: version 1 as the default, with the AMI, instance type and security group."
  />
</figure>

There's one version, **1**, and it's the **default**. Launch templates can't be edited: if you need a change, such as a new AMI after patching, you create **version 2** from version 1, change what you need, and tell the Auto Scaling group which version to use. Servers that are already running keep what they were launched with.

That's useful: you always know exactly what a server was built from, and you can go back to an older version if a new one breaks.

## Keep or delete

Keep it. It's free, and the next lab uses it.

## Summary

- A launch template is a saved set of launch settings: AMI, instance type, security group, role.
- The AMI is the disk; the launch template is everything else, and points at the AMI.
- Leave the subnet out, so the Auto Scaling group can choose zones.
- Templates have versions; you add a new version rather than editing.
