output "eks_cluster_role_arn" {
  value      = aws_iam_role.eks["cluster"].arn
  depends_on = [aws_iam_role_policy_attachment.cluster]
}

output "eks_node_role_arn" {
  value      = aws_iam_role.eks["node"].arn
  depends_on = [aws_iam_role_policy_attachment.node]
}
