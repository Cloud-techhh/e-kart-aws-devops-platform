variable "github_owner" {
  type = string
}

variable "github_owner_id" {
  type = number
}

variable "github_repository" {
  type = string
}

variable "github_repository_id" {
  type = number
}

variable "github_branch" {
  type = string
}

variable "ecr_repository_arns" {
  type = list(string)
}
