output "ecr_api_endpoint_id" {
  value = aws_vpc_endpoint.interface["ecr.api"].id
}

output "ecr_dkr_endpoint_id" {
  value = aws_vpc_endpoint.interface["ecr.dkr"].id
}

output "s3_endpoint_id" {
  value = aws_vpc_endpoint.s3.id
}

output "sts_endpoint_id" {
  value = aws_vpc_endpoint.interface["sts"].id
}

output "ec2_endpoint_id" {
  value = aws_vpc_endpoint.interface["ec2"].id
}

output "endpoints_ready" {
  description = "Order managed node creation after all endpoint resources."
  value       = true
  depends_on  = [aws_vpc_endpoint.interface, aws_vpc_endpoint.s3]
}
