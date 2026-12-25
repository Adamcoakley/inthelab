// The reference library: short, plain definitions learners can look up at any time.
// Used by /reference and by clickable labels in lab diagrams.
//
// Each term:
//   id       anchor on /reference (#id)
//   term     the name as written in the labs
//   match    extra spellings to recognise in diagram labels (lowercase)
//   group    which section of /reference it sits in
//   def      one or two plain sentences. No term may be used here that isn't itself defined.
//   lab      where the course teaches it properly (slug), so the definition never has to do all the work

export const groups = [
  { id: 'aws', title: 'AWS services and parts' },
  { id: 'network', title: 'Networking' },
  { id: 'access', title: 'Accounts, access and permissions' },
  { id: 'servers', title: 'Servers and Linux' },
];

export const terms = [
  // ---------- AWS services and parts
  { id: 'amazon-web-services', term: 'AWS', group: 'aws', def: 'Amazon Web Services. A company that rents out computers, storage and networks by the second, split into separate services.', lab: '00-01-what-is-the-cloud' },
  { id: 'iaas', term: 'IaaS, PaaS and SaaS', match: ['iaas', 'paas', 'saas'], group: 'aws', def: 'Three names for how much you look after yourself. With IaaS you rent a machine, like EC2. With PaaS you bring only your code. With SaaS you use a finished app, like Gmail.', lab: '00-01-what-is-the-cloud' },
  { id: 'region', term: 'Region', match: ['regions', 'eu-west-1'], group: 'aws', def: 'A part of the world where AWS has data centres, like Ireland (eu-west-1). Most things you create live in one Region and are invisible from the others.', lab: '01-03-console-and-regions' },
  { id: 'az', term: 'Availability Zone (AZ)', match: ['availability zone', 'az', 'eu-west-1a', 'eu-west-1b'], group: 'aws', def: 'One or more separate data centres inside a Region. A problem in one AZ shouldn\'t affect the others, so spreading servers across AZs keeps a site up.', lab: '02-02-carve-out-a-subnet' },
  { id: 'ec2', term: 'EC2', match: ['ec2 instance', 'instance', 'ec2'], group: 'aws', def: 'Elastic Compute Cloud: AWS\'s virtual machines. Each one is called an instance.', lab: '03-01-launch-a-server-you-cant-reach' },
  { id: 'vpc', term: 'VPC', match: ['your vpc', 'vpc'], group: 'aws', def: 'Virtual Private Cloud: your own private network inside one Region. Your servers live in it, and nothing gets in or out unless you set it up.', lab: '02-01-your-own-network-in-aws' },
  { id: 'subnet', term: 'Subnet', match: ['subnets', 'public subnet', 'private subnet', 'public-a', 'private-a'], group: 'aws', def: 'A smaller range of addresses carved out of a VPC, in one Availability Zone. What makes a subnet public or private is its route table.', lab: '02-02-carve-out-a-subnet' },
  { id: 'route-table', term: 'Route table', match: ['route table', 'route tables', 'main route table', 'public-rt', 'private-rt'], group: 'aws', def: 'The list of rules a subnet uses to decide where traffic goes next. Every subnet uses exactly one.', lab: '02-03-where-does-traffic-go' },
  { id: 'igw', term: 'Internet gateway', match: ['internet gateway', 'igw'], group: 'aws', def: 'The connection between a VPC and the internet. It only helps a subnet whose route table sends internet traffic to it.', lab: '02-03-where-does-traffic-go' },
  { id: 'public-subnet', term: 'Public subnet', group: 'aws', def: 'A subnet whose route table sends internet traffic (0.0.0.0/0) to an internet gateway. There is no "public" switch; it\'s only the route.', lab: '03-02-my-network-has-no-way-out' },
  { id: 'private-subnet', term: 'Private subnet', group: 'aws', def: 'A subnet with no route to an internet gateway. Nothing on the internet can reach servers in it, and they can\'t reach the internet either.', lab: '04-02-build-a-private-subnet' },
  { id: 'security-group', term: 'Security group', match: ['security group', 'security groups', 'web-sg', 'app-sg', 'bastion-sg'], group: 'aws', def: 'A firewall around a server. It lists what may come in. Replies to allowed traffic are always let back out, because it remembers connections.', lab: '03-03-why-cant-i-connect' },
  { id: 'nacl', term: 'Network ACL', match: ['network acl', 'nacl'], group: 'aws', def: 'A second firewall, around a whole subnet. Unlike a security group, it doesn\'t remember connections, so replies need their own rule.', lab: '03-05-a-second-firewall' },
  { id: 'ami', term: 'AMI', match: ['ami', 'amis', 'amazon linux 2023'], group: 'aws', def: 'Amazon Machine Image: the disk a server starts from, with its operating system and anything you\'ve installed. You can make your own and launch copies from it.', lab: '03-11-patch-it-then-make-a-template' },
  { id: 'instance-type', term: 'Instance type', match: ['t3.micro'], group: 'aws', def: 'How much CPU and memory a server gets. t3.micro means 2 virtual CPUs and 1 GiB of memory.', lab: '03-07-what-survives-a-restart' },
  { id: 'ebs', term: 'EBS volume', match: ['ebs', 'ebs volume'], group: 'aws', def: 'A server\'s disk. It\'s attached over AWS\'s network rather than built into the machine, which is why it survives a stop and start.', lab: '03-06-whats-inside-the-server' },
  { id: 'key-pair', term: 'Key pair', match: ['key pair', 'private key', 'public key'], group: 'aws', def: 'A lock and key for logging in. AWS puts the public key on the server; you keep the private key file. Lose the file and you lose that way in.', lab: '03-01-launch-a-server-you-cant-reach' },
  { id: 'public-ip', term: 'Public IP address', match: ['public ip', 'public ipv4'], group: 'aws', def: 'An address the internet can reach. In AWS it\'s lent to your server while it runs, and changes after a stop and start.', lab: '03-07-what-survives-a-restart' },
  { id: 'elastic-ip', term: 'Elastic IP', group: 'aws', def: 'A public IP address you keep until you release it. It\'s charged by the hour.', lab: '03-07-what-survives-a-restart' },
  { id: 'user-data', term: 'User data', group: 'aws', def: 'A script you hand to a server at launch. It runs once, as root, the first time the server boots.', lab: '03-08-rebuild-it-automatically' },
  { id: 'imds', term: 'Instance metadata service', match: ['metadata service', 'instance metadata', '169.254.169.254'], group: 'aws', def: 'A special address, 169.254.169.254, that every EC2 server can ask about itself: its ID, its addresses, and its temporary credentials.', lab: '03-06-whats-inside-the-server' },
  { id: 'bastion', term: 'Bastion host', match: ['bastion', 'bastion host'], group: 'aws', def: 'A small server in a public subnet that you connect through to reach private servers. It\'s the one controlled way in.', lab: '04-04-how-do-i-get-in' },
  { id: 'nat-gateway', term: 'NAT gateway', match: ['nat gateway', 'nat'], group: 'aws', def: 'Lets servers in a private subnet start connections to the internet, without letting the internet start connections to them. Charged for every hour it exists.', lab: '05-01-a-way-out-that-isnt-a-way-in' },
  { id: 's3', term: 'S3', group: 'aws', def: 'Simple Storage Service: storage for files, which AWS calls objects. Files live in containers called buckets.', lab: '03-10-files-that-outlive-the-server' },
  { id: 'cloudshell', term: 'CloudShell', group: 'aws', def: 'A command line that runs in your browser, already signed in as you, with the AWS CLI installed.', lab: '01-04-the-aws-cli' },
  { id: 'aws-cli', term: 'AWS CLI', group: 'aws', def: 'A program for managing AWS by typing commands instead of clicking in the console.', lab: '01-04-the-aws-cli' },
  { id: 'arn', term: 'ARN', group: 'aws', def: 'Amazon Resource Name: the full name AWS uses for one thing, like arn:aws:iam::123456789012:user/admin.', lab: '01-05-how-aws-charges-you' },
  { id: 'tag', term: 'Tag', match: ['tags', 'name tag'], group: 'aws', def: 'A label you add to a resource, like Name = inthelab-web-1. AWS advises keeping personal information out of tags.', lab: '01-05-how-aws-charges-you' },
  { id: 'budget', term: 'Budget', group: 'aws', def: 'An AWS Budgets alert that emails you when spending passes an amount you set. It only warns you; it doesn\'t stop anything.', lab: '01-01-create-your-aws-account' },

  // ---------- Networking
  { id: 'ip-address', term: 'IP address', match: ['ip', 'ipv4'], group: 'network', def: 'The number that tells a network where to deliver data, like 10.0.1.23.', lab: '00-02-how-computers-talk' },
  { id: 'private-ip', term: 'Private IP address', match: ['private ip'], group: 'network', def: 'An address that only works inside its own network, like 10.0.1.23 or 192.168.1.10. Many networks reuse the same ones.', lab: '00-02-how-computers-talk' },
  { id: 'port', term: 'Port', match: ['port 22', 'port 80', 'port 443'], group: 'network', def: 'A number that picks which program on a machine the traffic is for. 22 is SSH, 80 is HTTP, 443 is HTTPS.', lab: '00-02-how-computers-talk' },
  { id: 'protocol', term: 'Protocol', match: ['tcp', 'udp', 'http', 'https'], group: 'network', def: 'An agreed set of rules for a conversation between computers. TCP delivers data reliably; HTTP and HTTPS carry web pages.', lab: '00-02-how-computers-talk' },
  { id: 'dns', term: 'DNS', group: 'network', def: 'The system that turns a name like inthelab.ie into an IP address your computer can use.', lab: '00-02-how-computers-talk' },
  { id: 'cidr', term: 'CIDR', match: ['/16', '/24', 'cidr block', '10.0.0.0/16', '10.0.1.0/24'], group: 'network', def: 'The /number after an address, like 10.0.0.0/16. It says how many bits name the network; the rest name devices. A bigger number means a smaller range.', lab: '00-03-subnets-and-cidr-without-aws' },
  { id: 'route', term: 'Route', match: ['routes', 'local route'], group: 'network', def: 'A rule saying: traffic for this range of addresses goes to this next hop.', lab: '00-04-routes' },
  { id: 'default-route', term: 'Default route (0.0.0.0/0)', match: ['0.0.0.0/0', 'default route'], group: 'network', def: 'The route for "everything else". The most specific matching route always wins, so this one is used only when nothing else matches.', lab: '00-04-routes' },
  { id: 'router', term: 'Router', group: 'network', def: 'A device that passes traffic between networks, using its routes to decide where each packet goes next.', lab: '00-04-routes' },
  { id: 'firewall', term: 'Firewall', group: 'network', def: 'Something that decides which traffic is allowed in or out, using rules. Blocked traffic usually just disappears, so it looks like a broken server.', lab: '00-05-firewalls' },
  { id: 'inbound-outbound', term: 'Inbound and outbound', match: ['inbound', 'outbound'], group: 'network', def: 'Inbound traffic arrives at a machine; outbound traffic leaves it. Firewalls have separate rules for each.', lab: '00-05-firewalls' },
  { id: 'packet', term: 'Packet', match: ['packets'], group: 'network', def: 'A small piece of data with a destination address on it. Everything sent over a network is split into packets.', lab: '00-02-how-computers-talk' },
  { id: 'timeout', term: 'Connection timed out', match: ['timed out', 'timeout'], group: 'network', def: 'Nothing came back at all. Usually a missing route or a firewall silently dropping traffic, not a crashed server.', lab: '03-01-launch-a-server-you-cant-reach' },

  // ---------- Accounts, access and permissions
  { id: 'root-user', term: 'Root user', match: ['root'], group: 'access', def: 'The email and password that created the AWS account. It can do anything and can\'t be limited, so it\'s kept for the few jobs that need it.', lab: '01-01-create-your-aws-account' },
  { id: 'mfa', term: 'MFA', group: 'access', def: 'Multi-factor authentication: signing in needs your password plus a second check, like a code from your phone.', lab: '01-01-create-your-aws-account' },
  { id: 'iam', term: 'IAM', group: 'access', def: 'Identity and Access Management: the part of AWS that checks who sent each request and whether they\'re allowed to do it.', lab: '01-02-iam-who-can-do-what' },
  { id: 'iam-user', term: 'IAM user', match: ['user', 'admin'], group: 'access', def: 'A login for one person, with only the permissions you give it.', lab: '01-02-iam-who-can-do-what' },
  { id: 'iam-group', term: 'IAM group', match: ['group', 'admins'], group: 'access', def: 'A set of users. Permissions attached to the group apply to everyone in it.', lab: '01-02-iam-who-can-do-what' },
  { id: 'policy', term: 'Policy', match: ['policies', 'administratoraccess', 'readonlyaccess'], group: 'access', def: 'A document listing what\'s allowed: which actions, on which things. Anything no policy allows is denied.', lab: '01-02-iam-who-can-do-what' },
  { id: 'role', term: 'IAM role', match: ['role', 'roles', 'web-role'], group: 'access', def: 'Permissions that something borrows for a while, with no password. A server with a role gets temporary credentials that renew on their own.', lab: '03-09-unable-to-locate-credentials' },
  { id: 'credentials', term: 'Credentials', match: ['temporary credentials', 'access keys', 'access key'], group: 'access', def: 'What proves who you are to AWS. Temporary credentials expire on their own; access keys don\'t, which makes them risky to leave on a server.', lab: '03-09-unable-to-locate-credentials' },
  { id: 'least-privilege', term: 'Least privilege', group: 'access', def: 'Giving a person or server only the permissions it needs, and nothing more.', lab: '03-09-unable-to-locate-credentials' },
  { id: 'shared-responsibility', term: 'Shared responsibility', group: 'access', def: 'AWS secures the buildings, hardware and its own software. You secure everything you configure: who has access, what\'s open, and what\'s patched.', lab: '00-01-what-is-the-cloud' },

  // ---------- Servers and Linux
  { id: 'server', term: 'Server', group: 'servers', def: 'A computer built to run all the time and be used by other machines, rather than by a person sitting at it.', lab: '00-01-what-is-the-cloud' },
  { id: 'vm', term: 'Virtual machine', match: ['virtual machine', 'vm', 'virtualisation'], group: 'servers', def: 'A slice of a real machine that behaves like a complete computer with its own operating system. An EC2 instance is one.', lab: '00-01-what-is-the-cloud' },
  { id: 'os', term: 'Operating system', match: ['os', 'linux'], group: 'servers', def: 'The software that shares a machine\'s CPU, memory and disk between programs, like Linux or Windows.', lab: '00-01-what-is-the-cloud' },
  { id: 'cpu-memory', term: 'CPU and memory', match: ['cpu', 'memory', 'ram'], group: 'servers', def: 'The CPU does the work; memory holds what\'s running right now and is emptied when the machine turns off.', lab: '00-01-what-is-the-cloud' },
  { id: 'ssh', term: 'SSH', group: 'servers', def: 'Secure Shell: a way to log in to a server\'s command line from your own computer, over port 22.', lab: '03-01-launch-a-server-you-cant-reach' },
  { id: 'systemd', term: 'systemd', match: ['service'], group: 'servers', def: 'The part of Linux that starts programs as services, keeps them running, and starts them again after a reboot.', lab: '03-04-put-a-website-on-it' },
  { id: 'process', term: 'Process', group: 'servers', def: 'A program while it\'s running. Each one has a number, its process ID.', lab: '03-06-whats-inside-the-server' },
  { id: 'package-manager', term: 'Package manager', match: ['dnf'], group: 'servers', def: 'The tool that installs and updates software. On Amazon Linux it\'s dnf, and it downloads from the internet.', lab: '03-11-patch-it-then-make-a-template' },
  // ---------- Added with Phases 5 to 8
  { id: 'elb', term: 'Load balancer (ALB)', match: ['load balancer', 'application load balancer', 'alb'], group: 'aws', def: 'One public address in front of several servers. It sends each request to a server that\'s working, and stops using ones that aren\'t. ALB is short for Application Load Balancer.', lab: '06-03-one-address-for-both' },
  { id: 'target-group', term: 'Target group', match: ['target group', 'app-tg'], group: 'aws', def: 'The list of servers a load balancer can send requests to, and how it checks that each one is working.', lab: '06-03-one-address-for-both' },
  { id: 'listener', term: 'Listener', match: ['listener'], group: 'aws', def: 'The part of a load balancer that waits on one port, like 80 or 443, and decides what to do with requests that arrive there.', lab: '06-03-one-address-for-both' },
  { id: 'health-check', term: 'Health check', match: ['health check', 'health checks'], group: 'aws', def: 'A small request sent to a server every few seconds to see if it\'s working. Servers that fail stop getting visitors.', lab: '06-03-one-address-for-both' },
  { id: 'vpc-endpoint', term: 'VPC endpoint', match: ['s3 gateway endpoint', 'gateway endpoint', 'vpce', 'endpoint'], group: 'aws', def: 'A private connection from a VPC to an AWS service, without using the internet. Gateway endpoints, for S3 and DynamoDB, are free.', lab: '05-02-a-free-road-to-s3' },
  { id: 'session-manager', term: 'Session Manager', match: ['session manager', 'ssm agent', 'systems manager'], group: 'aws', def: 'Opens a terminal on a server from the AWS console, with no SSH key and no open ports. The server connects out to AWS, never the other way round.', lab: '05-03-no-keys-no-open-ports' },
  { id: 'launch-template', term: 'Launch template', match: ['launch template', 'app-lt'], group: 'aws', def: 'A saved set of launch settings: the AMI, instance type, security group and role. It\'s the recipe an Auto Scaling group follows.', lab: '07-01-a-recipe-for-a-server' },
  { id: 'asg', term: 'Auto Scaling group', match: ['auto scaling group', 'app-asg'], group: 'aws', def: 'Keeps the number of servers you asked for running, replaces broken ones, and can add more when it\'s busy.', lab: '07-02-servers-nobody-has-to-launch' },
  { id: 'cloudwatch', term: 'CloudWatch', match: ['cloudwatch'], group: 'aws', def: 'Collects measurements (metrics) and logs from your resources, and can raise an alarm when a number crosses a line.', lab: '09-01-tell-me-when-it-breaks' },
  { id: 'rds', term: 'RDS', match: ['rds', 'database'], group: 'aws', def: 'Relational Database Service: a database that AWS installs, patches and backs up for you.', lab: '07-05-where-does-the-data-live' },
  { id: 'secrets-manager', term: 'Secrets Manager', match: ['secrets manager', 'the secret'], group: 'aws', def: 'A safe for passwords and keys. An app keeps only the name of a secret, and its role decides whether it may read what\'s inside.', lab: '07-06-an-app-that-remembers' },
  { id: 'snapshot', term: 'Snapshot', match: ['snapshot'], group: 'aws', def: 'A copy of a disk or a database at one moment. You can make a new one from it later. It\'s kept, and charged for, until you delete it.', lab: '07-07-get-your-data-back' },
  { id: 'point-in-time', term: 'Point-in-time restore', match: ['automated backups'], group: 'aws', def: 'Making a new database from RDS\'s automatic backups, as it was at a second you choose. The latest you can go is about five minutes ago.', lab: '07-07-get-your-data-back' },
  { id: 'route53', term: 'Route 53', match: ['route 53'], group: 'aws', def: 'The AWS service for DNS. It keeps the records for your names and answers when anyone asks for the address behind one.', lab: '08-01-a-name-people-can-remember' },
  { id: 'hosted-zone', term: 'Hosted zone', match: ['hosted zone'], group: 'aws', def: 'All the DNS records for one domain, kept in Route 53.', lab: '08-01-a-name-people-can-remember' },
  { id: 'acm', term: 'Certificate Manager (ACM)', match: ['acm certificate', 'acm'], group: 'aws', def: 'Stores certificates for HTTPS and gives them to AWS services such as load balancers.', lab: '08-02-the-padlock' },
  { id: 'delegation', term: 'Delegation', match: ['delegation'], group: 'network', def: 'How DNS finds the right server: each level uses NS records to point to the name servers for the level below.', lab: '08-01-a-name-people-can-remember' },
  { id: 'self-signed', term: 'Self-signed certificate', match: ['self-signed certificate', 'self-signed'], group: 'network', def: 'A certificate you signed yourself. It can encrypt, but browsers refuse it because nobody they trust has checked the name.', lab: '08-02-the-padlock' },
  { id: 'waf', term: 'AWS WAF', match: ['aws waf', 'waf'], group: 'aws', def: 'A web application firewall. It reads each web request and can block it because of what\'s in it.', lab: '08-03-a-firewall-that-reads-requests' },
  { id: 'status-code', term: 'Status code', match: ['200', '403', '502'], group: 'network', def: 'The three-digit number at the start of every HTTP answer. 200 is fine, 403 is not allowed, 404 is not found, and 500 and up is a problem on the server\'s side.', lab: '00-02-how-computers-talk' },
  { id: 'tls', term: 'TLS and HTTPS', match: ['tls', 'https'], group: 'network', def: 'TLS is the encryption that turns HTTP into HTTPS. It keeps a conversation private and proves who you\'re talking to.', lab: '08-02-the-padlock' },
  { id: 'certificate', term: 'Certificate', match: ['certificate'], group: 'network', def: 'A file that proves a server really is the name it claims to be, signed by someone your browser trusts.', lab: '08-02-the-padlock' },
  { id: 'spof', term: 'Single point of failure', match: [], group: 'servers', def: 'Anything that takes everything else down with it when it breaks.', lab: '06-01-one-zone-is-one-point-of-failure' },
  // ---------- Added with Phases 9 to 11
  { id: 'metric', term: 'Metric', match: ['metric'], group: 'aws', def: 'A number that AWS records over time, like how many servers are unhealthy or how busy a CPU is.', lab: '09-01-tell-me-when-it-breaks' },
  { id: 'alarm', term: 'Alarm', match: ['alarm', 'cloudwatch alarm'], group: 'aws', def: 'Watches one metric and does something when it crosses a line you set, such as sending a message.', lab: '09-01-tell-me-when-it-breaks' },
  { id: 'sns', term: 'SNS topic', match: ['sns topic', 'sns'], group: 'aws', def: 'Simple Notification Service. You send one message to a topic, and everyone subscribed to it gets a copy, for example by email.', lab: '09-01-tell-me-when-it-breaks' },
  { id: 'log-group', term: 'Log group and log stream', match: ['log group', 'log stream'], group: 'aws', def: 'Where CloudWatch keeps log lines. A group holds one kind of log; inside it, each server writes to its own stream.', lab: '09-02-logs-that-outlive-the-server' },
  { id: 'instance-refresh', term: 'Instance refresh', match: ['instance refresh'], group: 'aws', def: 'Replaces the servers in an Auto Scaling group a few at a time, so they all use the newest launch template.', lab: '09-02-logs-that-outlive-the-server' },
  { id: 'flow-logs', term: 'VPC flow logs', match: ['flow log', 'flow logs'], group: 'aws', def: 'A record of the traffic in a network: who talked to whom, on which port, and whether it was accepted or rejected. It doesn\'t record what was said.', lab: '09-03-where-did-the-traffic-stop' },
  { id: 'cloudtrail', term: 'CloudTrail', match: ['cloudtrail'], group: 'aws', def: 'A record of the requests made to AWS: who created, changed or deleted what, and when. The last 90 days are free to search.', lab: '09-04-something-is-broken' },
  { id: 'iac', term: 'Infrastructure as code', match: [], group: 'aws', def: 'Writing down what you want to build in a file, and having a tool build it. The file can be checked, kept and used again.', lab: '10-01-write-it-down-once' },
  { id: 'cloudformation', term: 'CloudFormation', match: ['cloudformation'], group: 'aws', def: 'The AWS service that reads a template and builds what it describes.', lab: '10-01-write-it-down-once' },
  { id: 'template', term: 'Template', match: ['a template', 'the template'], group: 'aws', def: 'A text file that says which AWS resources should exist, and their settings.', lab: '10-01-write-it-down-once' },
  { id: 'stack', term: 'Stack', match: ['stack'], group: 'aws', def: 'The real resources CloudFormation built from a template. They\'re created, changed and deleted together.', lab: '10-01-write-it-down-once' },
  { id: 'change-set', term: 'Change set', match: ['change set'], group: 'aws', def: 'A preview of what would change in a stack. Nothing happens until you execute it.', lab: '10-03-change-it-without-breaking-it' },
  { id: 'drift', term: 'Drift', match: ['drift'], group: 'aws', def: 'A difference between what a template says and what\'s really there, usually because someone changed it by hand.', lab: '10-03-change-it-without-breaking-it' },
  { id: 'git', term: 'Git and GitHub', match: ['git', 'github'], group: 'servers', def: 'Git keeps every version of your files, with who changed what, and why. GitHub is a website that stores a copy.', lab: '10-04-keep-it-in-git' },
  { id: 'commit', term: 'Commit', match: ['commit'], group: 'servers', def: 'One saved version of your files in Git, with a name, a date and a message.', lab: '10-04-keep-it-in-git' },
];

// Commands used in the labs. `cmd` is shown as code; `does` is plain English.
export const commands = [
  { cmd: 'ssh -i key.pem ec2-user@IP', does: 'Log in to a server. -i is the private key file; ec2-user is the account to log in as.', lab: '03-01-launch-a-server-you-cant-reach' },
  { cmd: 'chmod 400 key.pem', does: 'Make a file readable by you only. SSH refuses keys other people could read.', lab: '03-01-launch-a-server-you-cant-reach' },
  { cmd: 'exit', does: 'Log out of the server and return to your own computer.', lab: '03-03-why-cant-i-connect' },
  { cmd: 'sudo <command>', does: 'Run a command as root, the Linux administrator account.', lab: '03-04-put-a-website-on-it' },
  { cmd: 'mkdir -p <folder>', does: 'Make a folder. -p means it\'s fine if it already exists.', lab: '03-04-put-a-website-on-it' },
  { cmd: 'curl -fsSL <url> -o <file>', does: 'Download from a web address and save it as a file.', lab: '03-04-put-a-website-on-it' },
  { cmd: 'curl -v <url>', does: 'Make a web request and show each step, so you can see where it stops.', lab: '04-05-my-private-server-cant-reach-the-internet' },
  { cmd: 'systemctl status <service>', does: 'Check whether a service is running. Press q to get back.', lab: '03-04-put-a-website-on-it' },
  { cmd: 'journalctl -u <service> -n 10', does: 'Show the last 10 lines a service wrote to its log.', lab: '03-06-whats-inside-the-server' },
  { cmd: 'pgrep -a <name>', does: 'Find running programs by name, with their process IDs.', lab: '03-06-whats-inside-the-server' },
  { cmd: 'sudo ss -tlnp', does: 'List the programs waiting for connections, and their ports.', lab: '03-06-whats-inside-the-server' },
  { cmd: 'nproc / free -h / df -h /', does: 'Count CPUs, show memory, and show disk space.', lab: '03-06-whats-inside-the-server' },
  { cmd: 'ip addr', does: 'Show the server\'s network cards and their IP addresses.', lab: '03-06-whats-inside-the-server' },
  { cmd: 'ec2-metadata --public-ipv4', does: 'Ask the metadata service for this server\'s public IP.', lab: '03-06-whats-inside-the-server' },
  { cmd: 'uptime', does: 'How long the machine has been running since it last started.', lab: '03-07-what-survives-a-restart' },
  { cmd: 'sudo dnf update -y', does: 'Download and install all available updates on Amazon Linux.', lab: '03-11-patch-it-then-make-a-template' },
  { cmd: 'aws sts get-caller-identity', does: 'Ask AWS who you are signed in as. The first thing to run when a command misbehaves.', lab: '01-04-the-aws-cli' },
  { cmd: 'aws <service> help', does: 'Show what a part of the AWS CLI can do.', lab: '01-04-the-aws-cli' },
  { cmd: 'nslookup <name>', does: 'Ask DNS for the address behind a name.', lab: '00-06-see-it-on-your-own-computer' },
  { cmd: 'curl -s -o /dev/null -w "%{http_code}\\n" <url>', does: 'Make a request and print only the status code.', lab: '08-03-a-firewall-that-reads-requests' },
  { cmd: 'mysql -h <endpoint> -u <user> -p', does: 'Connect to a MySQL database. -h is its address, -u is the user, and -p asks for the password.', lab: '07-05-where-does-the-data-live' },
  { cmd: 'git diff', does: 'Show what you\'ve changed since the last saved version.', lab: '10-04-keep-it-in-git' },
  { cmd: 'git revert HEAD --no-edit', does: 'Undo the latest saved version by adding a new one that does the opposite.', lab: '10-04-keep-it-in-git' },
  { cmd: 'aws s3 cp <from> <to>', does: 'Copy a file to or from S3. S3 addresses start with s3://.', lab: '03-10-files-that-outlive-the-server' },
];

// The order to check things in when you can't reach a server. Taught across Phases 0 to 4.
// Errors people paste in when they're stuck. `match` is the part to look for inside a longer pasted message.
export const errors = [
  { title: 'Connection timed out', match: ['timed out', 'timeout'], means: 'Nothing answered at all, so something is dropping the traffic on the way: a route, a network ACL or a security group. Use the checks in the next section.', lab: '03-03-why-cant-i-connect' },
  { title: 'Connection refused', match: ['connection refused'], means: "You reached the server, but no program is listening on that port. Check that the service is running, and that you're using the right port.", lab: '03-06-whats-inside-the-server' },
  { title: 'Permission denied (publickey)', match: ['publickey', 'permission denied'], means: "You reached the server, but it didn't accept your key. Check that you're using the key you chose at launch, and that the username is ec2-user.", lab: '03-01-launch-a-server-you-cant-reach' },
  { title: 'Unprotected private key file', match: ['unprotected'], means: 'Other people on your computer could read the key file, so ssh refuses to use it. Step 2 of the lab has the command that fixes it.', lab: '03-03-why-cant-i-connect' },
  { title: 'Could not resolve hostname', match: ['could not resolve hostname', 'name or service not known', 'no such host'], means: "The address in your command isn't a real one. Usually PUBLIC_IP is still there: replace it with your server's public IP address.", lab: '03-01-launch-a-server-you-cant-reach' },
  { title: 'Unable to locate credentials', match: ['unable to locate credentials'], means: "The AWS CLI doesn't know who you are. On a server, attach an IAM role. Don't type in access keys.", lab: '03-09-unable-to-locate-credentials' },
  { title: 'AccessDenied or 403 Forbidden', match: ['accessdenied', 'access denied', 'not authorized', 'unauthorizedoperation', '403', 'forbidden'], means: 'AWS knows who you are, but no policy allows what you asked for. On your own website, a 403 can also come from the firewall.', lab: '03-10-files-that-outlive-the-server' },
  { title: 'Command denied to user', match: ['command denied to user', '1142'], means: "You reached the database, and it knows who you are, but that user isn't allowed to do this. Its permissions come from GRANT.", lab: '07-07-get-your-data-back' },
  { title: '502 Bad Gateway', match: ['502', 'bad gateway'], means: "The load balancer passed your request to a server, and didn't get a proper answer. Check that the app is running.", lab: '06-04-pull-the-plug-on-a-zone' },
  { title: '503 Service Temporarily Unavailable', match: ['503', 'service temporarily unavailable', 'service unavailable'], means: 'The load balancer has no servers to send you to. Check the target group, then the Auto Scaling group.', lab: '09-04-something-is-broken' },
  { title: '504 Gateway Time-out', match: ['504', 'gateway time'], means: "The load balancer passed your request on, and no server answered in time. Check the servers' security group and network ACL.", lab: '06-03-one-address-for-both' },
  { title: 'NXDOMAIN or Non-existent domain', match: ['nxdomain', 'non-existent domain'], means: "DNS has no record of that name. Check the spelling, then the record in your hosted zone.", lab: '08-01-a-name-people-can-remember' },
  { title: 'ROLLBACK_COMPLETE', match: ['rollback_complete', 'rollback'], means: "One resource in the stack couldn't be created, so CloudFormation removed the rest. The Events tab says which one failed, and why.", lab: '10-01-write-it-down-once' },
];

export const troubleshooting = [
  { step: 'Is the server running?', detail: 'In the EC2 console, its state should be Running and its status checks should have passed.' },
  { step: 'Are you using the right address?', detail: 'From the internet you need its public IP, and that changes after a stop and start. A server in a private subnet has no public IP at all.' },
  { step: 'Does the subnet have a route out?', detail: 'Its route table needs 0.0.0.0/0 pointing at an internet gateway. Without it, traffic times out.', lab: '03-02-my-network-has-no-way-out' },
  { step: 'Does the network ACL allow it, both ways?', detail: 'Network ACLs don\'t remember connections, so the reply needs its own outbound rule.', lab: '03-05-a-second-firewall' },
  { step: 'Does the security group allow it in?', detail: 'Check the port (22 for SSH, 80 for HTTP) and the source (your current IP, which can change).', lab: '03-03-why-cant-i-connect' },
  { step: 'Is the program actually listening?', detail: 'On the server, sudo ss -tlnp shows what\'s waiting for connections, and systemctl status shows whether the service is running.', lab: '03-06-whats-inside-the-server' },
];

// Everything the course creates, in an order that lets each thing be deleted.
// `cost` marks what's charged while it exists, so a learner in a hurry knows what matters.
export const cleanup = [
  { what: 'Auto Scaling group', where: 'EC2, Auto Scaling Groups', cost: true, note: 'Delete this before its servers, or it will replace them. Then delete the launch template.' },
  { what: 'Load balancer', where: 'EC2, Load Balancers', cost: true, note: 'Then delete its target group. If AWS says that\'s in use, wait a minute and try again.' },
  { what: 'Servers', where: 'EC2, Instances', cost: true, note: 'Terminate, not stop. A stopped server still pays for its disk.' },
  { what: 'Database', where: 'Aurora and RDS, Databases', cost: true, note: 'Untick the final snapshot and the automated backups. Then delete any snapshots you made, and its subnet group.' },
  { what: 'Secrets', where: 'Secrets Manager', cost: true, note: 'The console makes you wait at least 7 days. Lab 7.7 has a command that does it now.' },
  { what: 'NAT gateway', where: 'VPC, NAT gateways', cost: true, note: 'Wait until it says Deleted before the next step.' },
  { what: 'Elastic IPs', where: 'VPC, Elastic IPs', cost: true, note: 'Release every address you\'re not using. Deleting a NAT gateway doesn\'t release its address.' },
  { what: 'WAF protection pack', where: 'WAF & Shield', cost: true, note: 'Remove the load balancer from it first, if it still exists.' },
  { what: 'Hosted zone', where: 'Route 53, Hosted zones', cost: true, note: 'Delete its records first, except NS and SOA.' },
  { what: 'AMI, then its snapshot', where: 'EC2, AMIs and Snapshots', cost: true, note: 'Deregistering the AMI can leave the snapshot behind, and that\'s the part you pay for.' },
  { what: 'S3 buckets', where: 'S3', cost: true, note: 'Empty the bucket first.' },
  { what: 'VPC', where: 'VPC, Your VPCs', cost: false, note: 'Deleting the VPC also deletes its subnets, route tables, internet gateway, endpoints and security groups.' },
  { what: 'Key pair, roles and certificates', where: 'EC2, IAM and Certificate Manager', cost: false, note: 'Free, but tidy.' },
];
