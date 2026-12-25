---
phase: 7
order: 5
title: Where does the data live?
type: lab
time: ~45 min
cost: ~$0.02/hour
costNote: "For a small database, deleted at the end. The load balancer and app servers aren't needed."
buildsOn: Lab 7.4
summary: Servers now come and go, so nothing important can live on them. Create a private MySQL database with RDS, find out who can reach it, and store something that outlives every server.
docs:
  - title: "Creating an Amazon RDS DB instance"
    url: https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_CreateDBInstance.html
  - title: "Working with a DB instance in a VPC"
    url: https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_VPC.WorkingWithRDSInstanceinaVPC.html
  - title: "Using AWS CloudShell in Amazon VPC"
    url: https://docs.aws.amazon.com/cloudshell/latest/userguide/using-cshell-in-vpc.html
  - title: "Amazon RDS for MySQL pricing"
    url: https://aws.amazon.com/rds/mysql/pricing/
draft: false
questions:
  - q: "Why shouldn't an app server in an Auto Scaling group store orders on its own disk?"
    options:
      - "Its disk is too slow"
      - "The disk goes when the server is replaced"
      - "Disks can't hold orders"
      - "It costs more than a database"
    correct: 1
    hint: "What happened to the server you stopped in Lab 7.3?"
    explain: "The group treats servers as replaceable. Anything stored on one disappears when that server does, and the other servers never had it. Shared data has to live somewhere every server can reach."

  - q: "<code>mysql</code> says <code>Can't connect to MySQL server</code> after 10 seconds. From another machine it says <code>Access denied</code>. What's the difference?"
    options:
      - "There isn't one; both mean the wrong password"
      - "The first never got there; the second was refused"
      - "The first reached it; the second didn't"
      - "The database restarted in between"
    correct: 1
    hint: "Which one got an answer?"
    explain: "A timeout means the network stopped you: no route, or a security group dropped the connection. Access denied is an answer from the database itself, so the network part works and the problem is the user or password."

  - q: "You delete a test database and leave the boxes in the dialog as they are. What happens?"
    options:
      - "Everything is gone, and you pay nothing more"
      - "Backups are kept, and they can cost money"
      - "The database is only paused"
      - "The app servers are deleted too"
    correct: 1
    hint: "Two boxes are already ticked."
    explain: "RDS assumes you care about your data, so it keeps a final snapshot and the automated backups unless you untick both. That's right for a real database, and a small surprise on the bill for a test one."
---

**What you'll do:** Build the last tier from Lab 4.1, a private database, and store something in it that no server failure can take away.

---

## The problem with replaceable servers

Refresh the hello page through your load balancer and watch **requests served**. The number jumps about, because each server keeps its own count in memory. When the group replaced a server in Lab 7.3, the new one started again from zero.

For a counter, nobody minds. Now imagine it was a list of orders. Half your customers' orders would be on one server and half on the other, and a replaced server would take its half with it.

So there's a rule for servers in an Auto Scaling group: **nothing you care about lives on them.** People call servers like this **stateless**. The data goes somewhere every server can reach:

- **Files**, like photos, go in S3. You did that in Lab 3.10.
- **Records**, like customers and orders, go in a **database**: a program built to store them, search them, and let many servers use them at once.

You could install a database on an EC2 server yourself. Then you'd also have to patch it, back it up and fix it at three in the morning. **Amazon RDS** (Relational Database Service) runs it for you: you choose the size, and AWS does the patching and backups.

<div class="diagram">
  <img
    src="/images/labs/07-05/data-tier.svg"
    alt="App servers in an Auto Scaling group, in private-a and private-b, come and go. They all connect on port 3306 to one RDS MySQL database in the private subnets. db-sg allows port 3306 only from app-sg."
    style="width:100%;height:auto;display:block;margin:0;border:0;border-radius:0;box-shadow:none;position:relative;z-index:1;"
  />
  <div class="dcap">servers come and go; the data stays in one place they can all reach</div>
</div>

<div class="callout why"><b>What this lab doesn't do.</b> The hello app has no use for a database, so you won't change it. You'll connect to the database yourself, from the same place and with the same security group as the app servers. That's the part that usually goes wrong.</div>

## Before you start

You don't need the load balancer or the app servers. If you've finished with them, set `{{ns}}-app-asg` to `0` and delete the load balancer, as at the end of Lab 7.4.

## Step 1: A security group for the database

Only your app servers should be able to reach the database. MySQL listens on port **3306**, which you met in Lab 0.5.

1. In the EC2 console, choose **Security Groups**, then **Create security group**.
2. **Security group name:** `{{ns}}-db-sg`
3. **Description:** `Database security group`
4. **VPC:** `{{ns}}-vpc`
5. Under **Inbound rules**, choose **Add rule**. **Type:** **MYSQL/Aurora**. **Source:** **Custom**, then `{{ns}}-app-sg`.

<figure class="screenshot">
  <img
    src="/images/labs/07-05/db-sg.png"
    alt="Creating db-sg in your VPC, with one inbound rule: MYSQL/Aurora on port 3306 from the app-sg security group."
  />
</figure>

6. Choose **Create security group**.

It's the same trick as the load balancer and the app servers in Lab 6.3. You now have a chain: the internet reaches `alb-sg`, only `alb-sg` reaches `app-sg`, and only `app-sg` reaches `db-sg`.

## Step 2: Tell RDS which subnets to use

RDS picks the subnet itself, from a list you give it called a **DB subnet group**.

1. Search for **RDS** and open **Aurora and RDS**. Choose **Subnet groups**, then **Create DB subnet group**.
2. **Name:** `{{ns}}-db-subnets`
3. **Description:** `Private subnets for the database`
4. **VPC:** `{{ns}}-vpc`
5. **Availability Zones:** `eu-west-1a` and `eu-west-1b`.
6. **Subnets:** `{{ns}}-private-a` and `{{ns}}-private-b`. Leave the public ones out.

<figure class="screenshot">
  <img
    src="/images/labs/07-05/subnet-group.png"
    alt="Creating a DB subnet group with your VPC, two Availability Zones, and private-a and private-b selected."
  />
</figure>

7. Choose **Create**.

A subnet group needs at least two zones, even for one database. That way RDS could move it to the other zone if you asked it to.

## Step 3: Create the database

This form is long, and its defaults are for a large company. Three choices matter most for your bill.

1. Choose **Databases**, then **Create database**.
2. **Engine type:** **MySQL**. The page starts on **Aurora**, which is AWS's own database and costs more.
3. **Choose a database creation method:** **Full configuration**.
4. **Templates:** **Sandbox**. The default, **Production**, runs two larger servers all the time.

<figure class="screenshot">
  <img
    src="/images/labs/07-05/create-database.png"
    alt="Create database with MySQL, Full configuration and the Sandbox template chosen."
  />
</figure>

5. **DB instance identifier:** `{{ns}}-db`
6. **Master username:** leave `admin`. This is a user inside the database. It has nothing to do with your AWS user of the same name.
7. **Credentials management:** **Self managed**. Type a **Master password** and confirm it. Use one you don't use anywhere else, and note it down: you'll need it in Step 5.
8. **Instance configuration** and **Storage:** leave them. Sandbox chooses `db.t4g.micro` and 20 GiB, the smallest sensible size.

Under **Connectivity**:

9. **Virtual private cloud (VPC):** `{{ns}}-vpc`. You can't change this later.
10. **DB subnet group:** `{{ns}}-db-subnets`
11. **Public access:** **No**. The database gets no public IP at all.
12. **Existing VPC security groups:** remove **default** and choose `{{ns}}-db-sg`.

<figure class="screenshot">
  <img
    src="/images/labs/07-05/connectivity.png"
    alt="Connectivity: your VPC, the db-subnets group, Public access set to No, and db-sg as the only security group."
  />
</figure>

13. Leave everything else, and choose **Create database**. If AWS suggests extras to add on, close the window.

The status says **Creating** for about five minutes. When it changes to **Available**, or **Backing-up** (which is fine too), choose `{{ns}}-db` and copy the **Endpoint**. It looks like `{{ns}}-db.abc123xyz.eu-west-1.rds.amazonaws.com`.

The endpoint is a name, not an IP address. If AWS ever moves the database, the name stays the same.

## Step 4: Try from outside

Open **CloudShell** and try to connect. It has a MySQL program already. Use your own endpoint:

```bash
mysql -h {{ns}}-db.abc123xyz.eu-west-1.rds.amazonaws.com -u admin --connect-timeout=10
```

- `-h` is the host to connect to, and `-u` is the database user.
- `--connect-timeout=10` gives up after 10 seconds.

```text
ERROR 2002 (HY000): Can't connect to MySQL server on '{{ns}}-db.abc123xyz.eu-west-1.rds.amazonaws.com' (110)
```

<div class="callout break"><b>Think about it first.</b> You're signed in as an administrator of this AWS account. Why can't you connect?</div>

Because CloudShell runs on a server that belongs to AWS, outside your VPC. Your permissions let you create and delete the database. They don't put you on its network. The database has no public address, so from out here there's no way to reach it.

That's what you want. A stranger with the right password would be stuck in the same place.

## Step 5: Try from inside

CloudShell can also run **inside** one of your subnets, with one of your security groups.

1. In CloudShell, choose **+**, then **Create VPC environment**.
2. **Name:** `{{ns}}-db-shell`
3. **Virtual private cloud (VPC):** `{{ns}}-vpc`
4. **Subnet:** `{{ns}}-private-a`
5. **Security group:** `{{ns}}-app-sg`. That makes this shell look like one of your app servers.

<figure class="screenshot">
  <img
    src="/images/labs/07-05/vpc-shell.png"
    alt="Creating a CloudShell VPC environment in your VPC, in private-a, with the app-sg security group."
  />
</figure>

6. Choose **Create**. It takes about a minute, and opens in a new tab.

Run the same command in the new tab:

```bash
mysql -h {{ns}}-db.abc123xyz.eu-west-1.rds.amazonaws.com -u admin --connect-timeout=10
```

```text
ERROR 1045 (28000): Access denied for user 'admin'@'10.0.2.202' (using password: NO)
```

Still an error, but a much better one. It came back straight away, and it came from the database: it even tells you your private IP. The network works. All that's missing is the password.

Add `-p`, which makes it ask for one. Nothing appears as you type:

```bash
mysql -h {{ns}}-db.abc123xyz.eu-west-1.rds.amazonaws.com -u admin -p
```

The prompt changes to `MySQL [(none)]>`. You're in.

## Step 6: Store something

You talk to a database in **SQL** (Structured Query Language). Each command ends with a semicolon. Run these one at a time:

```sql
CREATE DATABASE shop;
USE shop;
CREATE TABLE orders (id INT AUTO_INCREMENT PRIMARY KEY, item VARCHAR(50), ordered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP);
INSERT INTO orders (item) VALUES ('coffee'), ('tea');
SELECT * FROM orders;
```

- `CREATE DATABASE` makes a named space for your tables, and `USE` moves into it.
- `CREATE TABLE` makes a table with three columns: a number that counts up by itself, the item, and the time it was ordered.
- `INSERT` adds two rows.
- `SELECT *` shows every column of every row.

<figure class="screenshot">
  <img
    src="/images/labs/07-05/query.png"
    alt="Creating the orders table, inserting two rows, and SELECT returning coffee and tea with their times."
  />
</figure>

Now throw away the thing you're connected from. Type `exit`. In the `{{ns}}-db-shell` tab, choose **Actions**, then **Delete**, type `delete` and confirm. (Closing the tab isn't enough: that only hides it.) The shell and everything in it are gone, like a replaced server.

Create the VPC environment again, as in Step 5, and connect with your password. Then:

```sql
SELECT * FROM shop.orders;
```

Coffee and tea are still there. The data never depended on the machine you used.

## Step 7: Delete the database

It's charged by the hour, so delete it now.

1. In **Aurora and RDS**, choose **Databases** and select `{{ns}}-db`.
2. Choose **Actions**, then **Delete**.
3. **Untick** **Create final snapshot**, and **untick** **Retain automated backups**. Both start ticked, and AWS charges for storing them.
4. Tick the box to say you understand, type `delete me`, and choose **Delete**.
5. Deleting takes a few minutes. Refresh the list until `{{ns}}-db` is gone, because you pay for it until then.

<figure class="screenshot">
  <img
    src="/images/labs/07-05/delete-database.png"
    alt="The delete dialog with Create final snapshot and Retain automated backups both unticked, and delete me typed in."
  />
</figure>

<div class="callout break"><b>On a real database, leave both ticked.</b> A final snapshot is your last chance to get the data back after a mistake. Here there's nothing to keep.</div>

Then delete `{{ns}}-db-shell` again, with **Actions**, **Delete**. It's free, but it holds a place in your subnet. The subnet group and `{{ns}}-db-sg` are free. You can keep them, or delete them once the database has gone.

## One database, one zone

Your app servers survive a zone failing. This database wouldn't: it runs in one zone. RDS can keep a second copy in the other zone and switch to it by itself, which is called **Multi-AZ**. It costs about twice as much, because there are two of them. For a real site that takes orders, it's usually worth paying for.

## End of Phase 7

You no longer launch app servers yourself. You have:

- A **launch template**: the recipe.
- An **Auto Scaling group**: always at least one server in each zone, replaced when broken.
- A **scaling policy** you can add whenever you need it: more servers when it's busy, fewer when it's quiet, between limits you set.
- A plan for data: files in S3, records in a private database, and nothing important on the servers.

That's all three tiers from Lab 4.1. Your site is still on plain HTTP, at an address nobody could remember. That's Phase 8.

## Summary

- Servers in an Auto Scaling group should be stateless: anything that matters lives somewhere else.
- RDS runs a database for you, including patches and backups.
- Keep it private: private subnets, no public access, and a security group that only allows the app servers.
- A timeout means you never reached it. "Access denied" means you did.
- For learning, choose the Sandbox template, and untick the snapshot and backups when you delete it.
