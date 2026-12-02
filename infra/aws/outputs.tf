output "ecr_repository_url" {
  value = aws_ecr_repository.gateway.repository_url
}

output "load_balancer_dns_name" {
  value = aws_lb.gateway.dns_name
}

output "ecs_cluster_name" {
  value = aws_ecs_cluster.main.name
}
