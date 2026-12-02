variable "aws_region" {
  type        = string
  description = "AWS region for the gateway deployment."
  default     = "eu-central-1"
}

variable "environment" {
  type        = string
  description = "Deployment environment."
  default     = "production"
}

variable "vpc_id" {
  type        = string
  description = "Existing VPC for the deployment."
}

variable "public_subnet_ids" {
  type        = list(string)
  description = "At least two public subnets for the internet-facing ALB."
}

variable "private_subnet_ids" {
  type        = list(string)
  description = "Private subnets for the ECS service."
}

variable "container_image" {
  type        = string
  description = "Fully qualified gateway image URI, including tag."
}

variable "upstream_api_url" {
  type        = string
  description = "URL reachable by ECS that serves the LegaFetch Python API."
}

variable "desired_count" {
  type        = number
  default     = 2
}
