variable "aws_region" {
  type = string
}

variable "vpc_cidr" {
  type = string
}

variable "subnets" {
  description = "Public and private IPv4 CIDRs keyed by availability zone."
  type = map(object({
    public  = string
    private = string
  }))
}

variable "db_username" {
  type = string
}

variable "db_password" {
  type      = string
  sensitive = true
}
