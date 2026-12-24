---
phase: 10
order: 2
title: The whole app in one file
type: lab
time: ~35 min
cost: ~$0.06/hour
costNote: "While the load balancer and two servers are running."
buildsOn: Lab 10.1
summary: Read a template for the load balancer, target group, launch template and Auto Scaling group from Phases 6 and 7, then have it build the whole site while you wait.
docs:
  - title: "Refer to resource outputs in another CloudFormation stack"
    url: https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/walkthrough-crossstackref.html
  - title: "Parameters"
    url: https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/parameters-section-structure.html
  - title: "DependsOn attribute"
    url: https://docs.aws.amazon.com/AWSCloudFormation/latest/TemplateReference/aws-attribute-dependson.html
draft: false
questions:
  - q: "What are a template's <b>Outputs</b> for?"
    options:
      - "They list the errors from the last run"
      - "They return values that you or other stacks can use"
      - "They choose which Region to build in"
      - "They're comments for whoever reads the template"
    correct: 1
    hint: "How did the app stack find the VPC?"
    explain: "The network stack exported its VPC and subnet IDs, and the app stack imported them. You never copied an ID by hand. SiteUrl is an output too: it's the address you want to open."

  - q: "You try to delete the <b>network</b> stack while the app stack still exists. It's refused. Why?"
    options:
      - "Stacks can only be deleted after 24 hours"
      - "You need to be the root user"
      - "The app stack uses values it exports"
      - "The VPC has the wrong CIDR range"
    correct: 2
    hint: "What would the load balancer be left standing on?"
    explain: "While another stack imports a value, CloudFormation won't let you delete or change it. Delete the app stack first, then the network. It's the reverse of the order you built them in."

  - q: "A colleague in another account runs your two templates, with their own prefix and their own AMI. What do they get?"
    options:
      - "An error, because the names are already taken by you"
      - "A separate copy of your site, built the same way"
      - "Access to your servers"
      - "The same site, sharing your load balancer"
    correct: 1
    hint: "The template describes things. It doesn't contain them."
    explain: "A template is only a description. They get their own VPC, load balancer and servers, set up exactly like yours. This is how companies keep a test copy that matches the real one."
---

**What you'll do:** Read a template for everything you built in Phases 6 and 7, then have CloudFormation build it.

You need the `{{ns}}-network` stack from Lab 10.1, and your AMI, `{{ns}}-web-ami`.

---

## Two stacks, not one

You could put the network and the app in one template. Most teams don't, because they change at different speeds. A network might stay the same for years. An app changes every week, and nobody wants a mistake in the app to touch the network.

So there are two stacks. The app stack has to know which VPC and subnets to use, and the network stack tells it. That's what `Export` was for:

<div class="diagram">
  <img
    src="/images/labs/10-02/two-stacks.svg"
    alt="The network stack exports the VPC ID and the public and private subnet IDs. The app stack imports them, and puts the load balancer in the public subnets and the servers in the private subnets."
    style="width:100%;height:auto;display:block;margin:0;border:0;border-radius:0;box-shadow:none;position:relative;z-index:1;"
  />
  <div class="dcap">the network stack exports its IDs, the app stack imports them</div>
</div>

## Step 1: Read the template

[Download `app.yaml`](/files/app.yaml) and open it. You've made every one of these by hand:

| In the template | You built it in |
|---|---|
| `AlbSecurityGroup`, `AppSecurityGroup` | Lab 6.3 |
| `LoadBalancer`, `TargetGroup`, `Listener` | Lab 6.3 |
| `LaunchTemplate` | Lab 7.1 |
| `AppServers`, the Auto Scaling group | Lab 7.2 |

Find these lines:

**The rule from Lab 6.3.** The app servers accept HTTP from the load balancer's security group, and nothing else:

```yaml
SourceSecurityGroupId: !Ref AlbSecurityGroup
```

**The import.** This looks up a value that the network stack exported:

```yaml
VpcId: { "Fn::ImportValue": !Sub "${Prefix}-vpc-id" }
```

The network stack exported `{{ns}}-vpc-id`. That's why both stacks need the same prefix.

**A parameter with limits.** `Servers` has a `Default` of 2, a `MinValue` of 0 and a `MaxValue` of 4. If you type 40 by mistake, CloudFormation refuses before it creates anything.

<div class="callout why"><b>There's no NAT gateway in here.</b> The servers are private and can't reach the internet, and they don't need to. The app is already in your AMI, so there's nothing to download. That's the reason you made an AMI in Lab 3.11, and it saves about 5 cents an hour here.</div>

## Step 2: Build it

1. In **EC2 → AMIs**, copy the **AMI ID** of `{{ns}}-web-ami`. It starts with `ami-`.
2. In **CloudFormation**, create a stack from `app.yaml`. **Stack name:** `{{ns}}-app`
3. Fill in the parameters. **AmiId:** the ID you copied. **Prefix:** `{{ns}}`. **Servers:** `2`
4. Choose **Next** until you can choose **Submit**.

Watch the **Events** tab. The security groups and the target group start at the same moment, because they don't depend on each other. The Auto Scaling group waits for the listener. The load balancer takes the longest, usually two to three minutes.

If you think back to Labs 6.3 to 7.2, how long did this take you?

## Step 3: Open it

When it says **CREATE_COMPLETE**, open the **Outputs** tab:

<figure class="screenshot">
  <img
    src="/images/labs/10-02/site-url.png"
    alt="The Outputs tab of the app stack, with SiteUrl and the load balancer's address."
  />
</figure>

Open the link. If you get a 503 or 502, the servers are still starting. Give it a minute.

Refresh a few times, or run this in CloudShell with your own address:

```bash
for i in 1 2 3 4 5 6; do curl -s http://YOUR-ADDRESS | grep Hello; done
```

You'll see two servers, in two zones. When we ran it, the stack took three minutes from start to finish, and the first request worked.

## Step 4: What if you delete them in the wrong order?

Select the `{{ns}}-network` stack, choose **Delete stack**, and confirm.

It's refused. The message says that an export, such as `{{ns}}-vpc-id`, is **in use by** `{{ns}}-app`.

Nothing was damaged. Compare that with deleting things by hand, where you find out what depended on something after it's gone.

## Summary

- Split things that change at different speeds into separate stacks.
- `Export` in one stack and `ImportValue` in another pass values between them, with no copying of IDs.
- You can't delete a stack while another one uses its exports.
- The same two files can build a test copy, a second Region, or a replacement after a disaster.

## Keep or delete

**Going straight to the next lab?** Keep both stacks. It's about 6 cents an hour.

**Stopping here?** Delete `{{ns}}-app`. The load balancer and servers go with it. Next time, create it again from the file. Keeping `{{ns}}-network` is free.
