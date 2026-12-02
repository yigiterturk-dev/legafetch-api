# AWS gateway infrastructure

This stack deploys the Node.js gateway to ECS Fargate behind an Application Load
Balancer. The Python AI API remains an explicit upstream dependency, configured
with `upstream_api_url`; this keeps the first cloud migration small and honest.
That URL must point to the Python origin, not the public gateway URL, or the
gateway would proxy to itself.

Before applying, provide an existing VPC with two public and two private
subnets, and a bootstrap gateway image in ECR. Also create an S3 state bucket
and DynamoDB lock table.
Copy `terraform.tfvars.example` to `terraform.tfvars`,
replace placeholders, then run:

```bash
terraform init
terraform fmt -check
terraform validate
terraform plan
```

For CI, initialize with the state bucket and lock table passed via
`-backend-config`; never use an ephemeral local state file for deployment.

Client API keys are forwarded to the Python origin for validation; the gateway
does not inject a fallback key, so missing credentials fail closed.
