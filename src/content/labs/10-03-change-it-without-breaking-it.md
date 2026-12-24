---
phase: 10
order: 3
title: Change it without breaking it
type: lab
time: ~40 min
cost: ~$0.06/hour
costNote: "While the app stack is running. This lab ends by deleting it."
buildsOn: Lab 10.2
summary: Preview a change before you make it, find out why tidying a description would replace a firewall, and catch a change someone made by hand.
docs:
  - title: "Update stacks using change sets"
    url: https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/using-cfn-updating-stacks-changesets.html
  - title: "Update behaviours of stack resources"
    url: https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/using-cfn-updating-stacks-update-behaviors.html
  - title: "Detect unmanaged configuration changes with drift detection"
    url: https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/using-cfn-stack-drift.html
  - title: "Using drift-aware change sets"
    url: https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/drift-aware-change-sets.html
draft: false
questions:
  - q: "What does a <b>change set</b> do?"
    options:
      - "Changes the stack straight away"
      - "Shows what would change before it happens"
      - "Undoes the last change"
      - "Lists every change made in the last 90 days"
    correct: 1
    hint: "You deleted one in this lab. Did anything happen to the site?"
    explain: "A change set is a preview. You read it, then choose to execute it or delete it. A list of every change from the last 90 days is CloudTrail, from Lab 9.4."

  - q: "Drift detection says your security group is <b>MODIFIED</b>. What happened?"
    options:
      - "CloudFormation updated it from a new template"
      - "AWS changed the rules for everyone"
      - "Someone changed it outside CloudFormation"
      - "The stack was deleted"
    correct: 2
    hint: "The template and the real thing don't match. Which one moved?"
    explain: "Drift means the real resource no longer matches the template. Someone, or some other tool, changed it directly. CloudTrail can tell you who."

  - q: "A change set for a database shows <b>Replacement: True</b>. What will happen if you execute it?"
    options:
      - "The database restarts, and the data is still there"
      - "A new database is made, and the old one is deleted"
      - "Nothing, it's only a warning"
      - "The database moves to another zone"
    correct: 1
    hint: "What does replacing something mean for whatever was in it?"
    explain: "Replacement means a new one is created and the old one is deleted. For a security group that's harmless. For a database, it could mean losing everything. It's the column to read first."
---

**What you'll do:** Change a running site by changing its description, and learn to look before you do it.

You need both stacks from Lab 10.2.

---

## Look before you change

Up to now, to change something you opened it and changed it. With a stack, you change the description, and CloudFormation makes the real things match.

There's a danger in that. A small edit in a file can have a large effect on what's running, and a text file doesn't warn you. So CloudFormation offers a **change set**: a list of what would change, before it does.

## Step 1: Ask for three servers

1. Open the `{{ns}}-app` stack. Choose **Update stack**, then **Create a change set**.
2. Keep **Standard change set** and **Use existing template**. Choose **Next**.
3. **Change set name:** `three-servers`. Change **Servers** to `3`. Choose **Next**, then **Next** again, then **Create change set**.

<figure class="screenshot">
  <img
    src="/images/labs/10-03/three-servers.png"
    alt="The change set lists one resource, AppServers. Action: Modify. Replacement: False."
  />
</figure>

One resource changes: `AppServers`. The action is **Modify**, and **Replacement** is **False**. It'll change the group you have, not make a new one.

Nothing has happened yet. Choose **Execute change set**, and confirm. In about a minute, the stack says **UPDATE_COMPLETE**, and there's a third server in **EC2 → Instances**.

## Step 2: Tidy a description

Now something harmless. Open `app.yaml` and find the description of the app's security group:

```yaml
GroupDescription: App servers - HTTP from the load balancer only
```

Change the dash to a comma, so it says `App servers, HTTP from the load balancer only`. Save the file.

<div class="callout break"><b>Predict:</b> you've swapped a dash for a comma, in a description that nobody reads. How much will CloudFormation have to change?</div>

Create another change set. This time, choose **Replace existing template**, and upload your edited file. **Change set name:** `fix-the-wording`. Leave the parameters.

<figure class="screenshot">
  <img
    src="/images/labs/10-03/replacement.png"
    alt="The change set lists AppSecurityGroup with Replacement True, and LaunchTemplate with Replacement False."
  />
</figure>

**Replacement: True.** AWS doesn't let you change a security group's description after it's made. So the only way to do what you asked is to make a new security group and delete the old one. The launch template has to change too, because it refers to the security group.

For a security group, that's only a nuisance. Imagine the same line for a database.

<div class="callout why"><b>Read the Replacement column first.</b> <b>False</b> means it's changed where it is. <b>True</b> means a new one is made and the old one is deleted, with whatever was in it. <b>Conditional</b> means it depends on something that isn't known yet. AWS's documentation says which it'll be for every property, under <b>Update requires</b>.</div>

You decide the wording was fine. Choose **Delete change set**. The site hasn't noticed any of this. Undo the edit in your file, too.

## Step 3: Someone changes it by hand

It's late, the site's having a problem, and someone thinks the firewall might be the cause. Be that person:

1. Open **EC2 → Security Groups**, and select `{{ns}}-cfn-app-sg`.
2. Choose **Inbound rules**, then **Edit inbound rules**, then **Add rule**. **Type:** HTTP. **Source:** Anywhere-IPv4. Save.

It didn't help, and they forgot to undo it. Now the app servers accept web traffic from anywhere. The template still says they only accept it from the load balancer.

That gap is called **drift**: the real thing has moved away from its description. Nothing looks wrong. The site works. The next person to read the template will believe something that isn't true.

<div class="diagram">
  <img
    src="/images/labs/10-03/drift.svg"
    alt="The template says one rule: port 80 from the load balancer. The real security group has two: port 80 from the load balancer, and port 80 from anywhere, added by hand. Drift detection compares them and reports MODIFIED."
    style="width:100%;height:auto;display:block;margin:0;border:0;border-radius:0;box-shadow:none;position:relative;z-index:1;"
  />
  <div class="dcap">the template and the real thing no longer agree</div>
</div>

## Step 4: Find it

1. Open the `{{ns}}-app` stack. Choose **Stack actions**, then **Detect drift**.
2. Wait about 20 seconds. Choose **Stack actions** again, then **View drift results**.

<figure class="screenshot">
  <img
    src="/images/labs/10-03/drift.png"
    alt="Drift results: AppSecurityGroup is MODIFIED. The load balancer's security group, the servers and the launch template are IN_SYNC."
  />
</figure>

Everything is `IN_SYNC` except `AppSecurityGroup`, which is `MODIFIED`. Select it, and choose **View drift details**:

<figure class="screenshot">
  <img
    src="/images/labs/10-03/difference.png"
    alt="One difference: SecurityGroupIngress, change ADD, no expected value, current value port 80 over TCP."
  />
</figure>

`ADD` means there's a rule that the template doesn't have. **Ingress** is AWS's word for inbound. You know which rule it is. If you didn't, CloudTrail would tell you who added it, and when.

## Step 5: Put it back

There are two honest ways to deal with drift. If the change was right, add it to the template. If it was wrong, remove it. This one was wrong.

You could delete the rule by hand. Instead, let the template do it:

1. Choose **Update stack**, then **Create a change set**.
2. Under **Change set type**, choose **Drift-aware change set**. Keep **Use existing template**.
3. **Change set name:** `undo-drift`. Leave the parameters, and continue to **Create change set**.

<figure class="screenshot">
  <img
    src="/images/labs/10-03/undo-drift.png"
    alt="The drift-aware change set lists AppSecurityGroup: Modify, drift status Drifted, Replacement False."
  />
</figure>

A standard change set compares your new template with the **old template**. They're the same, so it would find nothing to do. A drift-aware one also looks at **what's really there**, so it finds the extra rule.

Execute it. When the stack is **UPDATE_COMPLETE**, look at the security group's inbound rules. The extra rule is gone.

<div class="callout why"><b>The rule that makes this work:</b> once something is in a stack, change it through the stack. In an emergency people will change things by hand, and that's reasonable. The habit to have is checking for drift the next morning.</div>

## Step 6: Delete the lot

Select `{{ns}}-app`, choose **Delete stack**, and confirm. Watch the **Events**. It works backwards: servers first, then the listener and load balancer, then the security groups.

When we ran it, it took three and a half minutes, mostly waiting for servers to terminate. Think back to the clean-up lists at the end of Phases 6 and 7. This is the same list, and you didn't have to remember it.

## Summary

- A **change set** shows what would change. Nothing happens until you execute it.
- **Replacement: True** means the old one is deleted. Read that column first.
- **Drift** is a difference between the template and what's really there.
- A **drift-aware change set** can put things back to how the template says they should be.

## Keep or delete

- **`{{ns}}-app`:** deleted in Step 6. Check that it's gone from the stack list, because it's the one that costs money.
- **`{{ns}}-network`:** free. Delete it too, unless you want to use it in Phase 11.
- **Your three templates:** keep them somewhere safe. Many people put theirs on GitHub. They have no passwords or keys in them, and it's a good thing to show an employer.
