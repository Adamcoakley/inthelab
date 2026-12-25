---
phase: 9
order: 2
title: Logs that outlive the server
type: lab
time: ~50 min
cost: ~$0.11/hour
costNote: "For the load balancer, two servers and a NAT gateway. The logs fit in the free tier."
buildsOn: Lab 9.1
summary: Read your app's log on one server, see why that isn't enough, then send every server's log to one place you can search.
docs:
  - title: "What is Amazon CloudWatch Logs?"
    url: https://docs.aws.amazon.com/AmazonCloudWatch/latest/logs/WhatIsCloudWatchLogs.html
  - title: "The CloudWatch agent configuration file"
    url: https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/CloudWatch-Agent-Configuration-File-Details.html
  - title: "Use an instance refresh to update instances in an Auto Scaling group"
    url: https://docs.aws.amazon.com/autoscaling/ec2/userguide/asg-instance-refresh.html
  - title: "CloudWatch Logs Insights query syntax"
    url: https://docs.aws.amazon.com/AmazonCloudWatch/latest/logs/CWL_QuerySyntax.html
draft: false
questions:
  - q: "What's the difference between a <b>log group</b> and a <b>log stream</b>?"
    options:
      - "A group is for errors and a stream is for everything else"
      - "A group is one application's logs; a stream is one server's"
      - "A group is free and a stream isn't"
      - "They're two names for the same thing"
    correct: 1
    hint: "You named the group. What did the agent name each stream after?"
    explain: "The group is where you search and set how long to keep the logs. Each server writes to its own stream inside it, named after its instance ID."

  - q: "The agent is installed and running, but no log group appears. Its own log says <b>AccessDeniedException</b>. What's missing?"
    options:
      - "An inbound rule in {{ns}}-app-sg"
      - "A policy on the server's role"
      - "A public IP on the server"
      - "A bigger instance type"
    correct: 1
    hint: "AccessDenied is never about the network."
    explain: "The request reached AWS and was refused, so the network is fine. The server's role has no permission to write logs. Attaching CloudWatchAgentServerPolicy to it fixes that."

  - q: "You create version 2 of the launch template and make it the default. What happens to the two servers already running?"
    options:
      - "They restart with the new version"
      - "Nothing, until they're replaced"
      - "They're terminated immediately"
      - "They run both versions"
    correct: 1
    hint: "Lab 7.1: a template is a recipe."
    explain: "A launch template is only used when a server is launched. Running servers keep what they were built with, which is why you need an instance refresh to replace them."
---

**What you'll do:** Send your app's log from every server to one place, so you can search all of them at once, and still read them after a server is gone.

---

## The graph says something's wrong. The log says what

In Lab 9.1 the graphs told you that requests were failing, and roughly where. They can't tell you which page, or what the app was doing at the time. For that you need its **log**: the lines of text a program writes as it works.

Your hello app writes one line for every request. On each server, systemd (Lab 3.4) collects them in the **journal**, Amazon Linux's built-in log.

## Step 1: Give the servers a way out

This lab needs your servers to reach AWS, for Session Manager and to send logs. They're in private subnets, so they need the NAT gateway from Lab 5.1. If you deleted it, create it again:

1. Follow Step 1 of Lab 5.1 to create `{{ns}}-nat` in `{{ns}}-public-a`.
2. Follow Step 3 of Lab 5.1 to send `0.0.0.0/0` to it in `{{ns}}-private-rt`. If the route is there but says **Blackhole**, it points at the old NAT gateway: edit it and choose the new one.

A **blackhole** route is one whose target no longer exists. Traffic that matches it is dropped.

## Step 2: Read the log on one server

1. In the EC2 console, select one of the servers in your group, and choose **Connect**, then **SSM Session Manager**. If it says **Not connected**, give it a few minutes: the agent had no way out until now.
2. Choose **Connect**, and run:

```bash
sudo journalctl -u hello -n 5
```

- `journalctl` reads the journal.
- `-u hello` shows only the `hello` service. The **u** is for unit, systemd's word for a service.
- `-n 5` shows the last five lines.

```text
Dec 23 02:14:02 ip-10-0-4-171 python3[1898]: 10.0.3.73 GET /
Dec 23 02:14:03 ip-10-0-4-171 python3[1898]: 10.0.1.103 GET /
Dec 23 02:14:04 ip-10-0-4-171 python3[1898]: 10.0.1.103 GET /
```

Each line has the time, the server, and then what the app wrote: who asked, and for what. `10.0.3.73` and `10.0.1.103` aren't visitors. They're your load balancer, which has an address in each public subnet.

<div class="callout break"><b>Think about it first.</b> A customer says the site gave them an error an hour ago. You have two servers, and the group replaced one of them since. Where's the line you need?</div>

It could be on either server, so you'd check both. With twenty servers, you'd check twenty. And if it was on the server that was replaced, it's gone: the journal is on its disk, and the disk was deleted with it.

It's the lesson of Lab 7.5 again. Nothing you care about should live on a server.

<div class="diagram">
  <img
    src="/images/labs/09-02/central-logs.svg"
    alt="An agent on each server sends every log line to one log group in CloudWatch Logs, with one stream per server. When a server is replaced, its stream stays."
    style="width:100%;height:auto;display:block;margin:0;border:0;border-radius:0;box-shadow:none;position:relative;z-index:1;"
  />
  <div class="dcap">servers come and go; their logs stay</div>
</div>

**CloudWatch Logs** stores log lines for you. A small program on each server, the **CloudWatch agent**, reads the journal and sends each line as it's written.

## Step 3: Give them permission

Sending logs is a request to AWS, so the server's role has to allow it.

1. Open **IAM**, **Roles**, and choose `{{ns}}-ssm-role`.
2. Choose **Add permissions**, then **Attach policies**.
3. Search for `CloudWatchAgentServerPolicy`, tick it, and choose **Add permissions**.

<figure class="screenshot">
  <img
    src="/images/labs/09-02/agent-policy.png"
    alt="Attaching CloudWatchAgentServerPolicy to {{ns}}-ssm-role."
  />
</figure>

Your launch template already gives this role to every server, so the new permission applies to all of them.

## Step 4: A new version of the recipe

You could install the agent by hand on both servers. Then the group would replace one, and the new one wouldn't have it. The change belongs in the launch template.

1. Open **Launch Templates**, select `{{ns}}-app-lt`, then choose **Actions**, **Modify template (Create new version)**.
2. **Template version description:** `hello app with logs sent to CloudWatch`
3. Leave everything else as it is. It's copied from version 1.
4. Scroll to the bottom, open **Advanced details**, and scroll down again to **User data**. Paste this:

```bash
#!/bin/bash
# Install the CloudWatch agent
dnf install -y https://amazoncloudwatch-agent-eu-west-1.s3.eu-west-1.amazonaws.com/amazon_linux/amd64/latest/amazon-cloudwatch-agent.rpm

# Tell it what to collect
cat > /opt/aws/amazon-cloudwatch-agent/etc/hello.json <<'EOF'
{
  "logs": {
    "logs_collected": {
      "journald": {
        "collect_list": [
          {
            "units": ["hello.service"],
            "log_group_name": "/{{ns}}/hello",
            "log_stream_name": "{instance_id}",
            "retention_in_days": 7
          }
        ]
      }
    }
  }
}
EOF

# Start it with that config
/opt/aws/amazon-cloudwatch-agent/bin/amazon-cloudwatch-agent-ctl -a fetch-config -m ec2 -s -c file:/opt/aws/amazon-cloudwatch-agent/etc/hello.json
```

<figure class="screenshot">
  <img
    src="/images/labs/09-02/user-data.png"
    alt="The user data box in the launch template, with the script pasted in."
  />
</figure>

You met user data in Lab 3.8: it runs once, as root, when a server first starts. This script does three things:

- **Installs the agent** from AWS's own S3 bucket. That's the newest version. The one in Amazon Linux's package list can be too old to read the journal.
- **Writes its settings.** `cat > file <<'EOF'` puts everything up to `EOF` into the file. The settings are **JSON**, a common format for settings: names and values, inside curly brackets.
- **Starts it** with those settings.

The four settings that matter:

- **units:** which services to read. Only yours.
- **log_group_name:** where the lines go. A **log group** holds the logs of one application.
- **log_stream_name:** a **log stream** is one source inside the group. `{instance_id}` is filled in by the agent, so each server gets its own.
- **retention_in_days:** delete lines after 7 days. If you don't set this, logs are kept forever, and you pay to store them.

5. Choose **Create template version**.

## Step 5: Use it

The group uses the template's **default** version, and that's still 1.

1. Select `{{ns}}-app-lt` again, then **Actions**, **Set default version**. Choose **2**, and **Set as default version**.

Look at your servers. Nothing has happened: a template is only used when a server is launched. You could terminate them one by one, but the group can do it for you.

An **instance refresh** replaces every server in the group, a few at a time, waiting for each new one to be healthy. It's how teams roll out a change without taking the site down.

2. Open `{{ns}}-app-asg`, and the **Instance refresh** tab. Choose **Start instance refresh**.
3. **Instance replacement method:** **Launch before terminating**. It starts a new server before it stops an old one, so there are never fewer than two.
4. **Instance warmup:** `60`. Your app is ready in well under a minute, and the default is five.
5. Leave the rest, scroll down, and choose **Start instance refresh**.

<figure class="screenshot">
  <img
    src="/images/labs/09-02/refresh.png"
    alt="Starting an instance refresh with Launch before terminating, and an instance warmup of 60 seconds."
  />
</figure>

It takes about five minutes. Your loop from Lab 9.1 is still sending requests the whole time. When it's done, check the load balancer's **Monitoring** tab: no new errors.

## Step 6: Search every server at once

1. Open **CloudWatch**, then **Logs**, **Log Management**, and choose `/{{ns}}/hello`.

There's one stream for each server. This picture has three, because one of them belongs to a server that's since been replaced.

<figure class="screenshot">
  <img
    src="/images/labs/09-02/streams.png"
    alt="The log group /{{ns}}/hello with a log stream for each server, named after its instance ID."
  />
</figure>

2. In **CloudShell**, ask for a page nobody else will ask for:

```bash
curl $ALB/find-me
```

```text
Hello from ip-10-0-4-171 (eu-west-1b)
```

3. Back in the log group, choose **View in Logs Insights**. A page called **Log Analytics** opens. **Logs Insights** is the older name for the same search.
4. Replace what's in the box with this, and choose **Run**:

```text
SOURCE "/{{ns}}/hello" START=-3600s END=0s
| fields @timestamp, @logStream, body.MESSAGE
| filter body.MESSAGE like "find-me"
| sort @timestamp desc
```

A query is a list of steps, separated by `|`. Each one passes its results to the next, the same as in Linux:

- `SOURCE` says which log group, and how far back: the last 3,600 seconds, an hour.
- `fields` chooses the columns. `@logStream` is the server, and `body.MESSAGE` is the line your app wrote.
- `filter` keeps only the lines that match.
- `sort` puts the newest first.

<figure class="screenshot">
  <img
    src="/images/labs/09-02/query.png"
    alt="The query's result: two lines with GET /find-me, each with the log stream of the server that answered it."
  />
</figure>

There's your request, and the server that answered it. You didn't need to know which one, and you didn't log in to anything. (We asked for this page twice, a few minutes apart. The server that answered the first time has already been replaced.)

If it says there are no results, wait a minute and run it again. Lines take a few seconds to arrive.

## Step 7: Throw the server away

1. Copy the instance ID from the **@logStream** column.
2. In the EC2 console, find that server, and choose **Instance state**, **Terminate instance**.
3. Wait until it's **Terminated**, then run the query again.

The line is still there. The group is already launching a replacement, which will send its own logs without you doing anything.

## What to write in a log

The hello app's log is short. For your own apps:

- **Write one line for each thing that happens,** with the time, what was asked for, and how it ended.
- **Write errors in full.** The message you'll want at four in the morning is the one that says what failed and why.
- **Never write secrets.** Passwords, keys and card numbers don't belong in a log. Many more people can read logs than can read your database.

## Keep or delete

Keep everything for Lab 9.3. If you're stopping for the day, set `{{ns}}-app-asg` to 0, delete `{{ns}}-alb`, then delete `{{ns}}-nat` and release its Elastic IP, as in Lab 5.3. The log group costs nothing at this size.

## Summary

- Metrics say that something is wrong. Logs say what.
- Logs on a server's disk are deleted with the server. Send them somewhere else as they're written.
- A **log group** holds one application's logs; each server has its own **log stream**.
- Changes to servers go in a new launch template version, and an **instance refresh** rolls it out.
- Always set how long to keep logs.
