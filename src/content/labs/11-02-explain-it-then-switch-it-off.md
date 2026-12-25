---
phase: 11
order: 2
title: Explain it, then switch it off
type: challenge
time: ~60 min
cost: Free
costNote: "You'll delete everything, and check that nothing is left running."
buildsOn: Lab 11.1
summary: Say why you built it that way, delete everything in the right order, check the bill, and decide what to learn next.
docs:
  - title: "AWS Certified Cloud Practitioner"
    url: https://aws.amazon.com/certification/certified-cloud-practitioner/
  - title: "AWS Certified Solutions Architect - Associate"
    url: https://aws.amazon.com/certification/certified-solutions-architect-associate/
  - title: "Analysing your costs with Cost Explorer"
    url: https://docs.aws.amazon.com/cost-management/latest/userguide/ce-what-is.html
draft: false
questions:
  - q: "Why delete the <b>Auto Scaling group</b> before its servers?"
    options:
      - "Servers in a group can't be terminated"
      - "The group would replace them"
      - "It's cheaper in that order"
      - "The servers hold the group's settings"
    correct: 1
    hint: "What's the group's whole purpose?"
    explain: "Keeping servers running is its job. Terminate one and it launches another, as you saw in Lab 7.3. Delete the group, and it terminates its servers for you."

  - q: "You deleted everything in <b>eu-west-1</b>, but the bill still grows by a few cents a day. What's a likely reason?"
    options:
      - "AWS charges for deleted resources for a month"
      - "Security groups cost money"
      - "Something is left in another Region, or a disk"
      - "Budgets cost money"
    correct: 2
    hint: "Which things aren't visible on the page you're looking at?"
    explain: "The console shows one Region at a time, and disks, snapshots and addresses don't disappear with the server they belonged to. Cost Explorer, grouped by Region and then by usage type, finds them."

  - q: "An interviewer asks: why is there no NAT gateway in your design? What's the strongest answer?"
    options:
      - "I forgot to add one"
      - "NAT gateways aren't secure"
      - "Nothing needs downloading, so it isn't needed"
      - "The course told me not to"
    correct: 2
    hint: "A good answer has a reason, and says what would change your mind."
    explain: "It shows you know what a NAT gateway is for, that you made a choice, and when the choice would be different. That's what they're listening for."
---

**What you'll do:** Explain what you built, delete it, and work out what comes next.

---

## Look at what you made

<div class="diagram">
  <img
    src="/images/labs/11-02/what-you-built.svg"
    alt="People reach a load balancer in two public subnets, one per zone. It passes requests to servers in two private subnets, kept running by one Auto Scaling group. CloudWatch watches the load balancer, and an alarm sends an email through SNS."
    style="width:100%;height:auto;display:block;margin:0;border:0;border-radius:0;box-shadow:none;position:relative;z-index:1;"
  />
  <div class="dcap">what you built, and every part of it is something you've broken</div>
</div>

In Lab 0.1, the question was what a server is. You can now build a network, put an app in it that survives losing a data centre, keep strangers away from it, and find out what's wrong when it stops.

## Part 1: Explain it

Building it is half of the job. The other half is being able to say why.

Answer these out loud, or write the answers down. Don't look anything up the first time. If you can't answer one, the lab beside it is the one to read again.

| Question | Go back to |
|---|---|
| A customer types in your address. What happens, step by step, until they see the page? | [0.2](/labs/00-02-how-computers-talk), [6.3](/labs/06-03-one-address-for-both) |
| What makes a subnet public? | [3.2](/labs/03-02-my-network-has-no-way-out), [4.2](/labs/04-02-build-a-private-subnet) |
| Why does the servers' rule name a security group, and not an IP address? | [6.3](/labs/06-03-one-address-for-both) |
| Security groups and network ACLs both block traffic. What's the difference? | [3.5](/labs/03-05-a-second-firewall), [9.3](/labs/09-03-where-did-the-traffic-stop) |
| A server dies at 3 a.m. What happens, and how long does it take? | [7.3](/labs/07-03-break-a-server-on-purpose) |
| How do you log in to a server that has no public address? | [5.3](/labs/05-03-no-keys-no-open-ports) |
| Where do the servers get permission to read from S3, with no keys on them? | [3.9](/labs/03-09-unable-to-locate-credentials) |
| Why shouldn't the shop's orders be stored on the servers? | [7.5](/labs/07-05-where-does-the-data-live) |
| Where does the app keep the database's password? | [7.6](/labs/07-06-an-app-that-remembers) |
| Someone deletes every order by mistake. What can you get back, and how long does it take? | [7.7](/labs/07-07-get-your-data-back) |
| The site's down. What do you look at first, second and third? | [9.4](/labs/09-04-something-is-broken) |
| What's the most expensive part of your design? What could you take away? | [1.5](/labs/01-05-how-aws-charges-you), [5.1](/labs/05-01-a-way-out-that-isnt-a-way-in) |

<div class="callout why"><b>"It depends" is a good start to an answer,</b> as long as you say what it depends on. "I'd use one NAT gateway for a test site and one per zone for a real one, because…" is better than either choice alone.</div>

If you have a friend who works in IT, ask them to pick three.

## Part 2: Write about it

One page, for someone who hasn't met you. Put it on GitHub with your drawing, next to the templates from Lab 10.4:

- **The problem.** Use the client's brief.
- **What you built,** with the drawing.
- **Three choices you made,** and why. What did you decide against?
- **What broke,** how you found it, and how long it took. This is the part people remember.
- **What it costs,** per month if it ran all the time.
- **What you'd do next.**

Say that you built it yourself in your own account while learning. That's true, and it's enough. Don't call it a production system or invent a client.

Check that there's nothing private in it: no account ID, no access keys, no email address that isn't yours.

## Part 3: Switch it off

Delete things in the opposite order to how you built them. If you used CloudFormation, delete the app stack, then the network stack.

If you built it by hand:

1. **Auto Scaling group.** It terminates its servers. Wait until they're terminated.
2. **Load balancer**, then the **target group**. If AWS says the target group is in use, wait a minute and try again.
3. **NAT gateway**, if you made one. Then release its **Elastic IP address**.
4. **CloudWatch alarm** and **SNS topic**.
5. **Launch template**.
6. **Security groups.** Delete the servers' group first, because its rule refers to the load balancer's.
7. **VPC.** Deleting it also deletes its subnets, route tables and internet gateway.

Then go through what's left from the rest of the course. Work down this list in order.

<div class="diagram">
  <img
    src="/images/labs/11-02/delete-order.svg"
    alt="Two ways to clean up. Delete a server first, and the Auto Scaling group launches a new one. Delete the Auto Scaling group first, and its servers go with it. Then delete the load balancer, the NAT gateway, and last of all the VPC."
    style="width:100%;height:auto;display:block;margin:0;border:0;border-radius:0;box-shadow:none;position:relative;z-index:1;"
  />
  <div class="dcap">delete the group before its servers, and the VPC last</div>
</div>

**These can cost money:**

| Where to look | What might be there |
|---|---|
| EC2 → **Auto Scaling Groups** | `{{ns}}-app-asg`. Delete this first. If it's set above 0, it replaces any server you delete |
| EC2 → **Load Balancers** | Should be empty |
| **WAF** | From Lab 8.3. About $7 a month if it's still there |
| EC2 → **Instances** | `{{ns}}-shop`, and any stopped servers. You still pay for their disks |
| EC2 → **Volumes** | Disks that aren't attached to anything |
| EC2 → **AMIs**, then **Snapshots** | `{{ns}}-web-ami`. Deregister the AMI, then delete its snapshot |
| VPC → **NAT gateways** | Should be empty, or say Deleted |
| EC2 → **Elastic IPs** | Any address at all |
| **RDS** → Databases, then Snapshots | From Labs 7.5 to 7.7. A stopped database starts itself again after seven days |
| **Secrets Manager** | `{{ns}}-shop-db`, from Lab 7.6. 40 cents a month |
| **Route 53** → Hosted zones | From Lab 8.1. 50 cents a month each |
| **CloudWatch** → Alarms, then Log groups | From Phase 9 |
| **S3** | Empty the bucket first, then delete it |
| **CloudFormation** | Stacks from Phase 10. Deleting a stack deletes what's in it |

**These are free, but tidy them up too:**

| Where to look | What might be there |
|---|---|
| EC2 → **Target Groups**, then **Launch Templates** | `{{ns}}-app-tg` and `{{ns}}-app-lt` |
| **SNS** → Topics | `{{ns}}-alarms` |
| **Certificate Manager** | The certificate from Lab 8.2 |
| VPC → **Your VPCs** | `{{ns}}-vpc`. Deleting it also deletes its subnets, route tables, security groups and S3 endpoint |
| **IAM** → Roles | `{{ns}}-web-role`, `{{ns}}-ssm-role` and `{{ns}}-flow-logs-role` |

If AWS won't delete a VPC, it tells you what's still inside. Delete that first, then try again.

Check the Region at the top right is **Europe (Ireland)** while you do this. If you ever used another Region, check it there too.

Keep your admin user, its MFA and your **budget**. The budget costs nothing, and it's the thing that'll tell you if you missed something.

## Part 4: Check the bill

In a day or two, open **Billing and Cost Management**, then **Cost Explorer**. Set it to **Daily**, and group by **Service**.

The bars should drop to nothing, or to a cent or two. If one doesn't, change the grouping to **Usage type**. The name says what it is: `EBS:VolumeUsage` is a disk, `PublicIPv4` is an address, `NatGateway-Hours` is what you think it is.

This is a good habit to keep. Nobody's impressed by a design that works if they're surprised by what it costs.

## What next?

It depends on what you want.

**A certificate.** AWS's exams test how services fit together, and you've now used many of them.

- **Cloud Practitioner** is the first level. It's about what each service is for, and how billing and support work. If the course was your first contact with AWS, start here.
- **Solutions Architect - Associate** asks you to choose between designs, like the brief in Lab 11.1. Phases 2 to 9 cover a good part of it. You'd still need to study storage, databases and serverless in more depth.

Neither needs a course that costs hundreds. AWS publishes the exam guide for free. Read it, tick what you've done here, and study the gaps. Check the current price and format on AWS's site before you book.

**A job.** Look at adverts for cloud support, junior cloud engineer or systems administrator. Count how many of the words you know now. Your write-up from Part 2 is what to send with your CV.

**More to build.** What this course didn't cover:

- **Containers** (Docker, then ECS): another way to package an app, instead of an AMI.
- **Serverless** (Lambda): code that runs only when it's needed, with no server to look after.
- **CI/CD:** building and releasing automatically each time the code changes.
- **Terraform:** like CloudFormation, and works with other clouds too. The ideas from Phase 10 carry over.

Whichever you choose, do it the same way. Build it small, break it, find out why, and switch it off.
