variable "name" {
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
