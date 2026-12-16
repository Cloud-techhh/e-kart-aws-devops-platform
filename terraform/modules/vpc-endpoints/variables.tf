variable "name_prefix" {
  type = string
}

variable "region" {
  type = string
}

variable "vpc_id" {
  type = string
}

variable "worker_security_group_id" {
  type = string
}

variable "private_subnet_ids" {
  type = map(string)
}

variable "private_route_table_id" {
  type = string
}
