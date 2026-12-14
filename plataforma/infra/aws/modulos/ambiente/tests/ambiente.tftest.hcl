# Pruebas de la plantilla (DRA-51) sin cuenta de AWS: los proveedores se simulan y se revisa el
# plan. Comprueban las decisiones de seguridad y de costo que no deben cambiar por descuido.
#   cd infra/aws/modulos/ambiente && terraform init && terraform test

mock_provider "aws" {
  mock_data "aws_caller_identity" {
    defaults = { account_id = "123456789012" }
  }
  mock_data "aws_region" {
    defaults = { region = "us-east-2" }
  }
  mock_data "aws_availability_zones" {
    defaults = { names = ["us-east-2a", "us-east-2b"] }
  }
  mock_data "aws_ssm_parameter" {
    defaults = { insecure_value = "ami-0123456789abcdef0" }
  }
  mock_data "aws_ec2_managed_prefix_list" {
    defaults = { id = "pl-3b927c52" }
  }
  mock_data "aws_sns_topic" {
    defaults = { arn = "arn:aws:sns:us-east-2:123456789012:dra-satipo-alertas" }
  }
}

mock_provider "random" {}

variables {
  ambiente = "qa"
  configuracion = {
    SESION_INACTIVIDAD = "30m"
  }
}

run "servidor_barato_y_sin_sorpresas" {
  command = plan

  assert {
    condition     = aws_instance.servidor.instance_type == "t4g.medium"
    error_message = "QA usa un t4g.medium por defecto."
  }
  assert {
    condition     = aws_instance.servidor.credit_specification[0].cpu_credits == "unlimited"
    error_message = "Créditos unlimited: con standard el servidor arranca sin créditos y Besu no alcanza a levantar (DRA-56)."
  }
  assert {
    condition     = aws_instance.servidor.root_block_device[0].volume_type == "gp3" && aws_instance.servidor.root_block_device[0].encrypted
    error_message = "El disco debe ser gp3 y cifrado."
  }
}

run "servidor_solo_accesible_desde_cloudfront" {
  command = plan

  assert {
    condition     = aws_vpc_security_group_ingress_rule.http_desde_cloudfront.prefix_list_id == "pl-3b927c52"
    error_message = "La única entrada debe ser la lista de prefijos de CloudFront."
  }
  assert {
    condition     = aws_vpc_security_group_ingress_rule.http_desde_cloudfront.from_port == 80 && aws_vpc_security_group_ingress_rule.http_desde_cloudfront.to_port == 80
    error_message = "Solo el puerto 80 (nginx) puede estar abierto."
  }
  assert {
    condition     = aws_vpc_security_group_ingress_rule.http_desde_cloudfront.cidr_ipv4 == null
    error_message = "No se abre el servidor a direcciones de internet."
  }
  assert {
    condition     = aws_instance.servidor.metadata_options[0].http_tokens == "required" && aws_instance.servidor.metadata_options[0].http_put_response_hop_limit == 1
    error_message = "IMDSv2 obligatorio y con un salto: los contenedores no deben leer las credenciales."
  }
}

run "buckets_privados" {
  command = plan

  assert {
    condition = alltrue([
      for b in aws_s3_bucket_public_access_block.privado :
      b.block_public_acls && b.block_public_policy && b.ignore_public_acls && b.restrict_public_buckets
    ])
    error_message = "Ningún bucket puede ser público."
  }
  assert {
    condition     = length(aws_s3_bucket_public_access_block.privado) == 3
    error_message = "Los tres buckets (artefactos, frontend y portal) deben bloquear el acceso público."
  }
  assert {
    condition     = aws_s3_bucket.artefactos.bucket == "dra-satipo-qa-123456789012-artefactos"
    error_message = "Los buckets llevan el ambiente y la cuenta en el nombre."
  }
}

# DRA-82: cada bucket niega todo acceso sin HTTPS; el del frontend y el del portal, además, solo se
# dejan leer por su propia distribución de CloudFront.
run "buckets_solo_https" {
  command = plan

  override_resource {
    override_during = plan
    target          = aws_s3_bucket.artefactos
    values          = { id = "dra-satipo-qa-123456789012-artefactos", arn = "arn:aws:s3:::dra-satipo-qa-123456789012-artefactos" }
  }
  override_resource {
    override_during = plan
    target          = aws_s3_bucket.frontend
    values          = { id = "dra-satipo-qa-123456789012-frontend", arn = "arn:aws:s3:::dra-satipo-qa-123456789012-frontend" }
  }
  override_resource {
    override_during = plan
    target          = aws_s3_bucket.portal
    values          = { id = "dra-satipo-qa-123456789012-portal", arn = "arn:aws:s3:::dra-satipo-qa-123456789012-portal" }
  }
  override_resource {
    override_during = plan
    target          = aws_cloudfront_distribution.sitio
    values          = { arn = "arn:aws:cloudfront::123456789012:distribution/EJEMPLO" }
  }

  assert {
    condition     = aws_s3_bucket_policy.artefactos.bucket != null && aws_s3_bucket_policy.frontend.bucket != null && aws_s3_bucket_policy.portal.bucket != null
    error_message = "Los tres buckets (artefactos, frontend y portal) deben tener su política."
  }
  assert {
    condition = alltrue([
      for p in [aws_s3_bucket_policy.artefactos, aws_s3_bucket_policy.frontend, aws_s3_bucket_policy.portal] : anytrue([
        for s in jsondecode(p.policy).Statement :
        s.Effect == "Deny" && s.Action == "s3:*" && s.Principal == "*" &&
        s.Condition.Bool["aws:SecureTransport"] == "false" &&
        length(s.Resource) == 2
      ])
    ])
    error_message = "Cada bucket debe negar todo acceso sin HTTPS, al bucket y a sus objetos."
  }
  assert {
    condition = alltrue([
      for p in [aws_s3_bucket_policy.frontend, aws_s3_bucket_policy.portal] : anytrue([
        for s in jsondecode(p.policy).Statement :
        s.Effect == "Allow" && s.Principal == { Service = "cloudfront.amazonaws.com" } && s.Action == "s3:GetObject"
      ])
    ])
    error_message = "El frontend y el portal deben seguir dejándose leer por su distribución de CloudFront."
  }
  assert {
    condition = !anytrue([
      for s in jsondecode(aws_s3_bucket_policy.artefactos.policy).Statement : s.Effect == "Allow"
    ])
    error_message = "El bucket de artefactos no permite nada por política: solo lo lee el servidor, con su rol."
  }
}

run "secretos_cifrados_en_parameter_store" {
  command = plan

  assert {
    condition     = alltrue([for p in aws_ssm_parameter.secreto : p.type == "SecureString"])
    error_message = "Los secretos van como SecureString (RNF03)."
  }
  assert {
    condition = toset(keys(aws_ssm_parameter.secreto)) == toset([
      "DB_PASSWORD", "PLATAFORMA_ADMIN_CONTRASENA", "ORIGEN_SECRETO", "PLATAFORMA_CLAVE_HMAC_DNI",
    ])
    error_message = "Faltan secretos del backend o de nginx."
  }
  assert {
    condition     = aws_ssm_parameter.configuracion["SESION_INACTIVIDAD"].name == "/dra-satipo/qa/SESION_INACTIVIDAD"
    error_message = "La configuración va bajo /dra-satipo/<ambiente>/, que es lo que lee el servidor."
  }
}

run "arranque_del_servidor" {
  command = plan

  assert {
    condition     = strcontains(aws_instance.servidor.user_data, "AMBIENTE=qa") && strcontains(aws_instance.servidor.user_data, "BUCKET_ARTEFACTOS=dra-satipo-qa-123456789012-artefactos")
    error_message = "El servidor debe saber su ambiente y su bucket de artefactos."
  }
  assert {
    condition     = strcontains(aws_instance.servidor.user_data, "docker-compose-linux-aarch64")
    error_message = "Docker Compose se instala para ARM."
  }
}

run "tipo_de_servidor_ajustable_pero_arm" {
  command = plan

  variables {
    tipo_instancia = "t3.medium"
  }

  expect_failures = [var.tipo_instancia]
}

run "cloudfront_rutas_y_cache" {
  command = plan

  assert {
    condition     = [for b in aws_cloudfront_distribution.sitio["plataforma"].ordered_cache_behavior : b.path_pattern] == ["/api/*", "/rpc"]
    error_message = "La plataforma envía /api/* y /rpc al servidor."
  }
  assert {
    condition     = [for b in aws_cloudfront_distribution.sitio["portal"].ordered_cache_behavior : b.path_pattern] == ["/api/verificacion/*"]
    error_message = "El portal solo envía /api/verificacion/* al servidor: el resto de la API no se publica."
  }
  assert {
    condition = alltrue(flatten([
      for d in aws_cloudfront_distribution.sitio : [
        for b in d.ordered_cache_behavior :
        b.cache_policy_id == "4135ea2d-6df8-44a3-9df3-4b5a84be39ad" && b.target_origin_id == "servidor" && b.viewer_protocol_policy == "https-only"
      ]
    ]))
    error_message = "La API y el RPC van al servidor, solo por HTTPS y sin caché."
  }
  assert {
    condition     = alltrue([for d in aws_cloudfront_distribution.sitio : d.default_cache_behavior[0].viewer_protocol_policy == "redirect-to-https"])
    error_message = "Las pantallas pasan siempre a HTTPS."
  }
  assert {
    condition     = length(aws_cloudfront_distribution.sitio["portal"].default_cache_behavior[0].function_association) == 1 && length(aws_cloudfront_distribution.sitio["plataforma"].default_cache_behavior[0].function_association) == 0
    error_message = "Solo el portal reescribe sus rutas (/verificar/{token}); la plataforma usa rutas con #."
  }
}

run "cloudfront_llega_al_servidor_con_el_secreto" {
  command = plan

  assert {
    condition = alltrue([
      for d in aws_cloudfront_distribution.sitio : anytrue([
        for o in d.origin : o.origin_id == "servidor" && one(o.custom_header).name == "X-Origen-Secreto"
      ])
    ])
    error_message = "CloudFront debe agregar el encabezado secreto que exige nginx."
  }
  assert {
    condition     = alltrue([for d in aws_cloudfront_distribution.sitio : length(d.custom_error_response) == 2 && alltrue([for e in d.custom_error_response : e.response_page_path == "/_estado/apagado.json" && e.response_code == 503])])
    error_message = "Con el servidor apagado (502/504) se entrega el aviso en JSON."
  }
  assert {
    condition     = strcontains(aws_s3_object.aviso_de_apagado["portal"].content, "El ambiente de QA está apagado")
    error_message = "El aviso dice que el ambiente está apagado, con el formato de error del backend."
  }
}

run "direcciones_para_el_backend" {
  command = plan

  assert {
    condition     = aws_ssm_parameter.direcciones["PLATAFORMA_PORTAL_URL"].name == "/dra-satipo/qa/PLATAFORMA_PORTAL_URL"
    error_message = "El backend recibe la dirección del portal para el QR."
  }
  assert {
    condition     = aws_ssm_parameter.direcciones["BESU_RPC_PUBLICA"].name == "/dra-satipo/qa/BESU_RPC_PUBLICA"
    error_message = "El backend recibe la dirección del RPC para MetaMask."
  }
}

# La plantilla de la cuenta (infra/aws/cuenta/cuenta.yml) solo deja crear roles y perfiles
# llamados dra-satipo-*-servidor: si este nombre cambia, el disparador Encender no tendría permiso.
run "nombres_que_permite_la_cuenta" {
  command = plan

  assert {
    condition     = can(regex("^dra-satipo-[a-z0-9]+-servidor$", aws_iam_role.servidor.name)) && aws_iam_instance_profile.servidor.name == aws_iam_role.servidor.name
    error_message = "El rol y el perfil del servidor deben llamarse dra-satipo-<ambiente>-servidor (cuenta.yml)."
  }
  assert {
    condition     = aws_iam_role_policy_attachment.ssm.policy_arn == "arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore"
    error_message = "La cuenta solo permite adjuntar al servidor la política de SSM administrada por AWS."
  }
}

# Primer QA – Encender (DRA-56): AWS rechazó una descripción con tildes. Solo admite
# a-zA-Z0-9, espacio y . _-:/()#,@[]+=&;{}!$*
run "descripciones_que_acepta_aws" {
  command = plan

  assert {
    condition = alltrue([
      for d in [
        aws_security_group.servidor.description,
        aws_vpc_security_group_ingress_rule.http_desde_cloudfront.description,
        aws_vpc_security_group_egress_rule.salida.description,
      ] : can(regex("^[a-zA-Z0-9 ._:/()#,@+=&;{}!$*\\[\\]-]*$", d))
    ])
    error_message = "Las descripciones del grupo de seguridad y sus reglas no pueden tener tildes ni eñes."
  }
}

# DRA-66: los respaldos son para PROD. Apagados (por defecto) no crean nada ni cuestan nada.
run "respaldos_apagados_por_defecto" {
  command = plan

  assert {
    condition     = length(aws_dlm_lifecycle_policy.respaldos) == 0 && length(aws_iam_role.respaldos) == 0
    error_message = "Sin respaldos_activos no se crea la política de copias ni su rol."
  }
  assert {
    condition     = aws_ssm_parameter.respaldos.value == "no"
    error_message = "El servidor debe saber que no hay respaldos (no instala el volcado de PostgreSQL)."
  }
  assert {
    condition     = aws_instance.servidor.tags["Respaldo"] == "dra-satipo-qa"
    error_message = "El servidor lleva la etiqueta con la que DLM lo encuentra."
  }
}

run "respaldos_encendidos" {
  command = plan

  variables {
    respaldos_activos   = true
    respaldos_retencion = 30
  }

  assert {
    condition     = length(aws_dlm_lifecycle_policy.respaldos) == 1
    error_message = "Con respaldos_activos se crea la política de copias."
  }
  assert {
    # El disco ya trae Ambiente (default_tags): copiar sus etiquetas y además agregar Ambiente hace
    # que AWS rechace la copia por etiqueta repetida (visto en QA con "Respaldar ahora").
    condition     = aws_dlm_lifecycle_policy.respaldos[0].policy_details[0].schedule[0].copy_tags == false && aws_dlm_lifecycle_policy.respaldos[0].policy_details[0].schedule[0].tags_to_add["Ambiente"] == "qa" && aws_dlm_lifecycle_policy.respaldos[0].policy_details[0].schedule[0].tags_to_add["TipoDeRespaldo"] == "diario"
    error_message = "Las copias diarias llevan sus propias etiquetas y no copian las del disco."
  }
  assert {
    condition     = aws_dlm_lifecycle_policy.respaldos[0].policy_details[0].resource_types == tolist(["INSTANCE"])
    error_message = "Se copia el servidor completo (todos sus discos en el mismo instante)."
  }
  assert {
    condition     = aws_dlm_lifecycle_policy.respaldos[0].policy_details[0].target_tags["Respaldo"] == "dra-satipo-qa"
    error_message = "La política copia solo el servidor de este ambiente."
  }
  assert {
    condition     = aws_dlm_lifecycle_policy.respaldos[0].policy_details[0].schedule[0].create_rule[0].times == tolist(["08:00"])
    error_message = "Por defecto, la copia es a las 08:00 UTC (03:00 de Lima)."
  }
  assert {
    condition     = aws_dlm_lifecycle_policy.respaldos[0].policy_details[0].schedule[0].create_rule[0].interval == 24
    error_message = "Una copia diaria."
  }
  assert {
    condition     = aws_dlm_lifecycle_policy.respaldos[0].policy_details[0].schedule[0].retain_rule[0].count == 30
    error_message = "Se conservan las últimas 30 copias."
  }
  assert {
    condition     = aws_iam_role.respaldos[0].name == "dra-satipo-qa-respaldos"
    error_message = "El rol termina en -respaldos: es el único que la cuenta deja entregar a DLM."
  }
  assert {
    condition     = jsondecode(aws_iam_role.respaldos[0].assume_role_policy).Statement[0].Principal.Service == "dlm.amazonaws.com"
    error_message = "Solo Data Lifecycle Manager puede usar el rol de respaldos."
  }
  assert {
    condition     = can(regex("^[0-9A-Za-z _-]+$", aws_dlm_lifecycle_policy.respaldos[0].description))
    error_message = "DLM solo acepta letras sin tildes, números, espacios y guiones en la descripción."
  }
  assert {
    condition     = aws_ssm_parameter.respaldos.value == "si"
    error_message = "El servidor debe saber que hay respaldos (instala el volcado de PostgreSQL)."
  }
}

run "hora_de_respaldo_invalida" {
  command = plan

  variables {
    respaldos_activos  = true
    respaldos_hora_utc = "3:00"
  }

  expect_failures = [var.respaldos_hora_utc]
}

run "monitoreo_apagado_por_defecto" {
  command = plan

  assert {
    condition     = length(aws_cloudwatch_metric_alarm.vigilante) == 0 && length(aws_cloudwatch_metric_alarm.servidor) == 0 && length(aws_cloudwatch_event_rule.copia_fallida) == 0 && length(data.aws_sns_topic.alertas) == 0
    error_message = "Sin monitoreo_activo no se crean alarmas ni la regla de copias fallidas, ni se busca el tema de SNS."
  }
  assert {
    condition     = aws_ssm_parameter.monitoreo.value == "no"
    error_message = "El servidor debe saber que no hay monitoreo (no instala el vigilante)."
  }
}

run "monitoreo_encendido" {
  command = plan

  variables {
    monitoreo_activo = true
  }

  assert {
    condition     = toset(keys(aws_cloudwatch_metric_alarm.vigilante)) == toset(["plataforma", "blockchain", "ipfs", "disco"]) && length(aws_cloudwatch_metric_alarm.servidor) == 1
    error_message = "Una alarma por cada parte que revisa el vigilante, y otra para la máquina."
  }
  assert {
    condition = alltrue([for a in values(aws_cloudwatch_metric_alarm.vigilante) :
      a.namespace == "DRA-Satipo" && a.dimensions["Ambiente"] == "qa" && a.period == 300 &&
      a.evaluation_periods == 2 && a.datapoints_to_alarm == 2 &&
      a.alarm_actions == toset(["arn:aws:sns:us-east-2:123456789012:dra-satipo-alertas"]) &&
    a.ok_actions == a.alarm_actions])
    error_message = "Cada alarma lee la métrica del vigilante de su ambiente, avisa tras dos revisiones fallidas y manda el correo al fallar y al recuperarse."
  }
  assert {
    # Con el servidor caído el vigilante no reporta: una sola alerta (la plataforma), no cuatro.
    condition     = aws_cloudwatch_metric_alarm.vigilante["plataforma"].treat_missing_data == "breaching" && aws_cloudwatch_metric_alarm.vigilante["blockchain"].treat_missing_data == "notBreaching" && aws_cloudwatch_metric_alarm.vigilante["ipfs"].treat_missing_data == "notBreaching"
    error_message = "Solo la alarma de la plataforma cuenta como falla que el vigilante deje de reportar."
  }
  assert {
    condition     = aws_cloudwatch_metric_alarm.vigilante["disco"].comparison_operator == "GreaterThanThreshold" && aws_cloudwatch_metric_alarm.vigilante["disco"].threshold == 85
    error_message = "El disco avisa al superar el 85 %."
  }
  assert {
    condition     = aws_cloudwatch_metric_alarm.vigilante["blockchain"].alarm_name == "dra-satipo-qa - La blockchain no produce bloques"
    error_message = "El nombre de la alarma dice en español qué falla, y es el asunto del correo."
  }
  assert {
    condition     = jsondecode(aws_cloudwatch_event_rule.copia_fallida[0].event_pattern).detail.result == ["failed"]
    error_message = "La regla avisa solo de las copias que fallan."
  }
  assert {
    condition     = aws_ssm_parameter.monitoreo.value == "si"
    error_message = "El servidor debe instalar el vigilante."
  }
}

run "umbral_de_disco_invalido" {
  command = plan

  variables {
    monitoreo_activo       = true
    monitoreo_disco_umbral = 99
  }

  expect_failures = [var.monitoreo_disco_umbral]
}

run "el_servidor_solo_publica_en_su_espacio" {
  command = plan

  assert {
    condition     = jsondecode(aws_iam_role_policy.metricas.policy).Statement[0].Action == "cloudwatch:PutMetricData" && jsondecode(aws_iam_role_policy.metricas.policy).Statement[0].Condition.StringEquals["cloudwatch:namespace"] == "DRA-Satipo" && length(jsondecode(aws_iam_role_policy.metricas.policy).Statement) == 1
    error_message = "El servidor solo publica métricas, y solo en el espacio DRA-Satipo."
  }
}

# Dominio propio (DRA-91). Sin dominio (QA) nada cambia: solo la dirección *.cloudfront.net.
run "sin_dominio_solo_cloudfront_net" {
  command = plan

  assert {
    condition     = alltrue([for d in aws_cloudfront_distribution.sitio : length(d.aliases) == 0 && d.viewer_certificate[0].cloudfront_default_certificate])
    error_message = "Sin dominio propio las distribuciones usan el certificado *.cloudfront.net y ningún alias."
  }
}

run "dominio_propio_en_las_mismas_distribuciones" {
  command = plan

  variables {
    dominios = {
      plataforma = "plataforma.ejemplo.org.pe"
      portal     = "verificacion.ejemplo.org.pe"
    }
    certificado_arn = "arn:aws:acm:us-east-1:123456789012:certificate/ejemplo"
    dominio_activo  = true
  }

  assert {
    condition     = tolist(aws_cloudfront_distribution.sitio["plataforma"].aliases) == ["plataforma.ejemplo.org.pe"] && tolist(aws_cloudfront_distribution.sitio["portal"].aliases) == ["verificacion.ejemplo.org.pe"]
    error_message = "Cada distribución responde también con su nombre propio."
  }
  assert {
    condition = alltrue([
      for d in aws_cloudfront_distribution.sitio :
      d.viewer_certificate[0].acm_certificate_arn == "arn:aws:acm:us-east-1:123456789012:certificate/ejemplo"
      && d.viewer_certificate[0].ssl_support_method == "sni-only"
      && d.viewer_certificate[0].minimum_protocol_version == "TLSv1.2_2021"
    ])
    error_message = "El dominio propio usa el certificado de ACM, con SNI (sin costo extra) y TLS 1.2 como mínimo."
  }
  assert {
    condition     = aws_ssm_parameter.direcciones["PLATAFORMA_PORTAL_URL"].value == "https://verificacion.ejemplo.org.pe"
    error_message = "El QR de los PDF nuevos lleva el dominio del portal."
  }
  assert {
    condition     = aws_ssm_parameter.direcciones["BESU_RPC_PUBLICA"].value == "https://plataforma.ejemplo.org.pe/rpc"
    error_message = "MetaMask recibe el RPC por el dominio de la plataforma."
  }
}

run "dominio_sin_certificado_no_se_activa" {
  command = plan

  variables {
    dominios = {
      plataforma = "plataforma.ejemplo.org.pe"
      portal     = "verificacion.ejemplo.org.pe"
    }
    dominio_activo = true
  }

  expect_failures = [var.dominio_activo]
}
