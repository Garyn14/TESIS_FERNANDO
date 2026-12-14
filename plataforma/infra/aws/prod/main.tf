# Ambiente de PROD, fase 1 (DRA-65): el mismo módulo de QA, encendido las 24 horas, con respaldos y
# monitoreo, y con las direcciones *.cloudfront.net (el dominio de la DRA se agrega después a las
# mismas distribuciones, sin romper los QR ya emitidos). Se crea y actualiza con el disparador
# "PROD – Desplegar"; no se aplica a mano. No hay disparador para apagarlo ni destruirlo.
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

variable "tipo_instancia" {
  description = "Tamaño del servidor de PROD. Se cambia sin perder datos (entrada del disparador)."
  type        = string
  default     = "t4g.medium"
}

module "ambiente" {
  source = "../modulos/ambiente"

  ambiente       = "prod"
  tipo_instancia = var.tipo_instancia
  disco_gb       = 30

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
