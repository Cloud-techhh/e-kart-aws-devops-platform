aws_region = "ap-south-1"
vpc_cidr   = "10.0.0.0/16"
subnets = {
  ap-south-1a = {
    public  = "10.0.1.0/24"
    private = "10.0.11.0/24"
  }
  ap-south-1b = {
    public  = "10.0.2.0/24"
    private = "10.0.12.0/24"
  }
}
db_username = "ecommerce_admin"
