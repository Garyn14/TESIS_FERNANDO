package pe.drasatipo.plataforma.verificacion;

import java.sql.Types;
import java.time.Clock;
import java.time.OffsetDateTime;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * DRA-88: guarda cada verificación del portal público, para los indicadores. Solo la fecha, el
 * medio, el resultado y, si se encontró, el documento: nada de quien consulta.
 *
 * <p>Se llama fuera de la transacción de la verificación, que ya terminó, así que el INSERT se
 * confirma solo (una transacción aparte). Nunca hace fallar la verificación: si no se puede
 * guardar, el error queda en el registro del servidor y la persona recibe su resultado igual.
 */
@Component
public class RegistroDeVerificaciones {

  private static final Logger LOG = LoggerFactory.getLogger(RegistroDeVerificaciones.class);

  /** Cómo llegó la consulta: con el QR (token) o escribiendo el código. */
  public enum Medio {
    QR,
    CODIGO
  }

  /** Blockchain o IPFS no respondieron: "No se pudo verificar en este momento". */
  static final String NO_DISPONIBLE = "NO_DISPONIBLE";

  private final NamedParameterJdbcTemplate jdbc;
  private final Clock reloj;

  public RegistroDeVerificaciones(NamedParameterJdbcTemplate jdbc, Clock reloj) {
    this.jdbc = jdbc;
    this.reloj = reloj;
  }

  /**
   * @param clave el token del QR o el código escrito; solo sirve para encontrar el documento y no
   *     se guarda
   */
  public void registrar(Medio medio, String resultado, String clave) {
    try {
      String codigo =
          medio == Medio.CODIGO
              ? VerificacionDeAutenticidad.normalizarCodigo(clave).orElse(null)
              : null;
      String token = medio == Medio.QR ? clave : null;
      boolean conDocumento = !ResultadoVerificacion.Resultado.NO_VALIDO.name().equals(resultado);
      jdbc.update(
          """
          INSERT INTO verificacion_publica (realizada_en, medio, resultado, documento_id)
          VALUES (:en, :medio, :resultado,
                  CASE WHEN :conDocumento THEN
                    (SELECT d.id FROM documento d WHERE d.token_qr = :token OR d.codigo = :codigo)
                  END)
          """,
          new MapSqlParameterSource()
              .addValue("en", OffsetDateTime.now(reloj))
              .addValue("medio", medio.name())
              .addValue("resultado", resultado)
              .addValue("conDocumento", conDocumento)
              .addValue("token", token, Types.VARCHAR)
              .addValue("codigo", codigo, Types.VARCHAR));
    } catch (RuntimeException e) {
      LOG.error(
          "No se pudo guardar la verificación por {} ({}) para los indicadores",
          medio,
          resultado,
          e);
    }
  }
}
