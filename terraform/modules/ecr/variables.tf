variable "repository_names" {
  description = "Names of the private ECR repositories to manage."
  type        = set(string)
}

variable "immutable_repositories" {
  description = "Repositories whose published tags cannot be overwritten."
  type        = set(string)
  default     = []
}
