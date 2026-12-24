---
phase: 0
order: 6
title: See it on your own computer
type: lab
time: ~20 min
cost: Free
costNote: "No AWS account needed."
buildsOn: Lab 0.5
summary: Open a terminal and find your own IP address, your router, a DNS answer and a blocked port, using nothing but your computer.
draft: false
questions:
  - q: "Your computer says its address is <code>192.168.1.10</code>, but a website says you're <code>86.44.12.7</code>. Why?"
    options:
      - "One of them is wrong"
      - "One is private, one is your router's"
      - "Your computer has two network cards"
      - "The website is guessing"
    correct: 1
    hint: "Which of the two is in a private range?"
    explain: "192.168.1.10 only means something inside your home. Your router shares one public address between every device in the house, and that's the one websites see. An AWS server works the same way, as you'll see in Phase 3."

  - q: "<code>nslookup</code> gives you an address for a website, but the page won't load. Which stop can you cross off?"
    options:
      - "The firewall"
      - "DNS"
      - "The server"
      - "The port"
    correct: 1
    hint: "What does nslookup do?"
    explain: "The name was turned into an address, so DNS worked. The problem is somewhere after that: the route, a firewall, the port or the server."

  - q: "You connect to a port and nothing happens for 5 seconds, then it gives up. What's the most likely reason?"
    options:
      - "The name doesn't exist"
      - "Something is dropping your traffic"
      - "The website is very busy"
      - "Your password is wrong"
    correct: 1
    hint: "Silence isn't the same as a no."
    explain: "A firewall usually drops traffic without answering, so all you see is silence. If the machine had received it and had nothing on that port, it would have said no straight away."
---

**What you'll do:** Use a terminal to find the pieces from this phase on your own computer: your address, your router, DNS, the hops to a server, and a port that's closed.

---

## Open a terminal

A **terminal** is an app where you type commands instead of clicking. You'll use one throughout this course, so this is a good place to meet it: nothing here can break your computer, and nothing costs money.

<div class="os-switch">
<div class="os-tabs"><button type="button" data-os-pick="mac">macOS / Linux</button><button type="button" data-os-pick="windows">Windows</button></div>
<div class="os-panel" data-os="mac">

On a Mac, press <kbd>Cmd</kbd> + <kbd>Space</kbd>, type `Terminal`, and press <kbd>Enter</kbd>. On Linux, look for **Terminal** in your apps.

</div>
<div class="os-panel" data-os="windows">

Open the Start menu, type `PowerShell`, and press <kbd>Enter</kbd>.

</div>
</div>

You'll see a line of text with a cursor after it. That's the **prompt**: it's waiting for you. Type a command, press <kbd>Enter</kbd>, and the answer appears underneath. To stop a command that's taking too long, press <kbd>Ctrl</kbd> + <kbd>C</kbd>.

## Step 1: Find your private IP and your router

<div class="os-switch">
<div class="os-tabs"><button type="button" data-os-pick="mac">macOS / Linux</button><button type="button" data-os-pick="windows">Windows</button></div>
<div class="os-panel" data-os="mac">

On a Mac, your address, then your router's:

```bash
ipconfig getifaddr en0
route -n get default | grep gateway
```

If the first line prints nothing, try `en1` instead of `en0`. On Linux, use these:

```bash
hostname -I
ip route | grep default
```

</div>
<div class="os-panel" data-os="windows">

```powershell
ipconfig
```

Find the section for your Wi-Fi or Ethernet, and look for **IPv4 Address**, **Subnet Mask** and **Default Gateway**.

</div>
</div>

Your address probably starts with `192.168`, or maybe `10` or `172`: a private address, from Lab 0.2. The **gateway** is your router, from Lab 0.4: where your computer sends anything that isn't on your own network.

<div class="callout why"><b>What's a subnet mask?</b> An older way of writing the number after the slash. <code>255.255.255.0</code> means the same as <code>/24</code>: the first three numbers are the network.</div>

## Step 2: Find your public IP

Ask a website what address it sees you coming from:

<div class="os-switch">
<div class="os-tabs"><button type="button" data-os-pick="mac">macOS / Linux</button><button type="button" data-os-pick="windows">Windows</button></div>
<div class="os-panel" data-os="mac">

```bash
curl -4 https://checkip.amazonaws.com
```

</div>
<div class="os-panel" data-os="windows">

```powershell
curl.exe -4 https://checkip.amazonaws.com
```

</div>
</div>

`curl` fetches whatever is at a web address and prints it. `-4` tells it to use IPv4.

It's a different address from Step 1. This is your router's **public** address. Every device in your home shares it, and it's what the rest of the internet sees.

## Step 3: Ask DNS a question

```text
nslookup example.com
```

`nslookup` asks a DNS server for the address behind a name. The answer has two parts: the DNS server you asked, and the addresses it gave you.

Now ask for a name that doesn't exist:

```text
nslookup this-name-does-not-exist.example.com
```

This time DNS answers that it can't find it. When you see an error like that, you know the problem is the name. Nothing has tried to connect to anything yet.

## Step 4: Watch the hops

<div class="os-switch">
<div class="os-tabs"><button type="button" data-os-pick="mac">macOS / Linux</button><button type="button" data-os-pick="windows">Windows</button></div>
<div class="os-panel" data-os="mac">

```bash
traceroute -n -m 12 1.1.1.1
```

</div>
<div class="os-panel" data-os="windows">

```powershell
tracert -d -h 12 1.1.1.1
```

</div>
</div>

Each line is one **hop**: a router that passed your traffic along. The first one is your own router, the gateway from Step 1. After that come your internet provider's, and then others you've never heard of.

Some lines show only `*`. Those routers passed your traffic on but didn't answer. That's normal.

## Step 5: Knock on two ports

Ask the same machine for a page on port 80, then on port 81. `-m 5` gives up after 5 seconds, and `-o` with `/dev/null` (or `NUL` on Windows) throws the page away, because you only want the status code:

<div class="os-switch">
<div class="os-tabs"><button type="button" data-os-pick="mac">macOS / Linux</button><button type="button" data-os-pick="windows">Windows</button></div>
<div class="os-panel" data-os="mac">

```bash
curl -4 -s -m 5 -o /dev/null -w "%{http_code}\n" http://example.com:80
curl -4 -sS -m 5 -o /dev/null http://example.com:81
```

</div>
<div class="os-panel" data-os="windows">

```powershell
curl.exe -4 -s -m 5 -o NUL -w "%{http_code}`n" http://example.com:80
curl.exe -4 -sS -m 5 -o NUL http://example.com:81
```

</div>
</div>

Port 80 answers `200` straight away. Port 81 is silent for five seconds, then:

```text
curl: (28) Connection timed out after 5002 milliseconds
```

It's the same machine and the same route, and DNS worked both times. Only the port changed. Something in front of that machine drops anything sent to port 81, which is exactly what a firewall does.

<div class="callout break"><b>Remember what that silence looked like.</b> It's the most common failure in this whole course. When something in AWS times out, it's almost always a missing route or a firewall rule, and now you've seen one from the outside.</div>

## Summary

- Your computer has a private address; your router has a public one that the whole house shares.
- The default gateway is your router: the way out of your network.
- `nslookup` tests DNS on its own, before anything connects.
- A timeout means traffic was dropped on the way.

You've now seen every idea from Phase 0 on a real network. Next, you'll build your own in AWS.
