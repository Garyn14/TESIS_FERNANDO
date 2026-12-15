# Ambiente de PROD, fase 1 (DRA-65): el mismo módulo de QA, encendido las 24 horas, con respaldos y
# monitoreo, y con las direcciones *.cloudfront.net. El dominio drasatipo.org.pe (DRA-91) se agrega a
# las mismas distribuciones, sin romper los QR ya emitidos. Se crea y actualiza con el disparador
# "PROD – Desplegar"; no se aplica a mano. Se apaga con "PROD – Apagar" (solo a mano); no hay disparador para destruirlo.
#   terraform init -backend-config="bucket=<bucket del estado>"

terraform {
  required_version = ">= 1.10"

  backend "s3" {
    key          = "prod/terraform.tfstate"
    region       = "us-east-2"
    encrypt      = true
    use_lockfile = true # bloqueo en el mismo bucket, sin DynamoDB
  }

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
}

provider "aws" {
  # Región fija de la cuenta (DRA-55), la misma de QA.
  region = "us-east-2"

  # Etiquetas en todos los recursos: el costo de PROD se ve aparte en Cost Explorer.
  default_tags {
    tags = {
      Proyecto = "dra-satipo"
      Ambiente = "prod"
      Gestion  = "terraform"
    }
  }
}

# CloudFront solo acepta certificados de ACM de us-east-1, aunque el servidor esté en Ohio.
provider "aws" {
  alias  = "us_east_1"
  region = "us-east-1"

  default_tags {
    tags = {
      Proyecto = "dra-satipo"
      Ambiente = "prod"
      Gestion  = "terraform"
    }
  }
}

variable "tipo_instancia" {
  description = "Tamaño del servidor de PROD. Se cambia sin perder datos (entrada del disparador)."
  type        = string
  default     = "t4g.medium"
}

# Dominio propio (DRA-91): drasatipo.org.pe, comprado en Punto.pe, con el DNS de la RCP. Se conecta
# en dos fases porque ACM solo emite el certificado cuando existe el registro CNAME de validación:
#   1. dominio_activo = false: se crea el certificado y el despliegue muestra los registros que hay
#      que crear en el DNS (salida "validacion_dns").
#   2. dominio_activo = true: Terraform espera a que ACM valide, y las distribuciones pasan a
#      responder también con el dominio.
locals {
  dominios = {
    plataforma = "plataforma.drasatipo.org.pe"
    portal     = "verificacion.drasatipo.org.pe"
  }
  dominio_activo = true
}

resource "aws_acm_certificate" "dominio" {
  provider = aws.us_east_1

  domain_name               = local.dominios.plataforma
  subject_alternative_names = [local.dominios.portal]
  validation_method         = "DNS"

  lifecycle {
    create_before_destroy = true
  }
}

# Solo existe en la fase 2: espera a que ACM encuentre los registros de validación en el DNS.
resource "aws_acm_certificate_validation" "dominio" {
  provider = aws.us_east_1
  count    = local.dominio_activo ? 1 : 0

  certificate_arn = aws_acm_certificate.dominio.arn
}

module "ambiente" {
  source = "../modulos/ambiente"

  ambiente       = "prod"
  tipo_instancia = var.tipo_instancia
  disco_gb       = 30

  dominios        = local.dominios
  dominio_activo  = local.dominio_activo
  certificado_arn = local.dominio_activo ? aws_acm_certificate_validation.dominio[0].certificate_arn : null

  # PROD no se apaga: respaldos diarios (DRA-66) y alarmas (DRA-68) siempre encendidos.
  respaldos_activos = true
  monitoreo_activo  = true

  # Sesión de 30 minutos, sincronización con la blockchain cada 30 segundos y plazo de firma de
  # 15 minutos.
  configuracion = {
    PLATAFORMA_ADMIN_NOMBRE             = "Administrador"
    SESION_INACTIVIDAD                  = "30m"
    PLATAFORMA_SINCRONIZACION_INTERVALO = "30s"
    PLATAFORMA_FIRMA_PLAZO              = "15m"
  }
}

output "ambiente" {
  description = "Datos del ambiente de PROD que usan los disparadores."
  value       = module.ambiente
}

output "validacion_dns" {
  description = "Registros CNAME que hay que crear en el DNS de drasatipo.org.pe para que ACM valide el certificado (fase 1 de DRA-91)."
  value = [
    for o in aws_acm_certificate.dominio.domain_validation_options : {
      nombre = o.resource_record_name
      tipo   = o.resource_record_type
      valor  = o.resource_record_value
    }
  ]
}

output "dominios" {
  description = "Nombres propios de PROD y la distribución de CloudFront a la que apunta cada uno (CNAME de la fase 2)."
  value = {
    plataforma = { nombre = local.dominios.plataforma, apunta_a = module.ambiente.plataforma_dominio }
    portal     = { nombre = local.dominios.portal, apunta_a = module.ambiente.portal_dominio }
  }
}
