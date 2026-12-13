package pe.drasatipo.plataforma.verificacion;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import pe.drasatipo.plataforma.ContenedoresDePrueba;
import pe.drasatipo.plataforma.billeteras.ContratoFalso;
import pe.drasatipo.plataforma.documentos.DocumentosDePrueba;
import pe.drasatipo.plataforma.documentos.IpfsDePrueba;

/** DRA-88 (E10): cada verificación del portal se guarda, sin nada de quien consulta. */
@SpringBootTest(properties = "plataforma.dni.clave-hmac=" + DocumentosDePrueba.CLAVE_HMAC)
@AutoConfigureMockMvc
@Import({ContenedoresDePrueba.class, IpfsDePrueba.class, ContratoFalso.Configuracion.class})
class RegistroDeVerificacionesTest {

  private static final AtomicInteger visitantes = new AtomicInteger();

  @Autowired MockMvc mvc;
  @Autowired JdbcTemplate jdbc;
  @Autowired PasswordEncoder codificador;
  @Autowired ContratoFalso contrato;

  @AfterEach
  void sinFallas() {
    contrato.caido = false;
  }

  private ResultActions desde(String ip, String ruta) throws Exception {
    return mvc.perform(
        get(ruta)
            .with(pedido -> {
              pedido.setRemoteAddr(ip);
              return pedido;
            }));
  }

  /** Una IP nueva en cada consulta, para no tocar el límite. */
  private ResultActions consultar(String ruta) throws Exception {
    int n = visitantes.incrementAndGet();
    return desde("10.50.%d.%d".formatted(n / 250, n % 250 + 1), ruta);
  }

  private long ultimoId() {
    return jdbc.queryForObject("SELECT coalesce(max(id), 0) FROM verificacion_publica", Long.class);
  }

  /** Las verificaciones guardadas después de {@code id}: medio, resultado y documento. */
  private List<Map<String, Object>> despuesDe(long id) {
    return jdbc.queryForList(
        """
        SELECT v.medio, v.resultado, d.codigo
        FROM verificacion_publica v LEFT JOIN documento d ON d.id = v.documento_id
        WHERE v.id > ? ORDER BY v.id
        """,
        id);
  }

  private String token(String codigo) {
    return jdbc.queryForObject(
        "SELECT token_qr FROM documento WHERE codigo = ?", String.class, codigo);
  }

  @Test
  void cadaVerificacionSeGuardaConSuMedioSuResultadoYSuDocumento() throws Exception {
    DocumentosDePrueba d = new DocumentosDePrueba(mvc, jdbc, codificador, contrato);
    var director = d.director();
    String valido = d.firmado(director, d.area("ADMINISTRACION"));
    String anulado = d.firmado(director, d.area("ADMINISTRACION"));
    contrato.anular(director.billetera(), anulado);
    long antes = ultimoId();

    consultar("/api/verificacion/" + token(valido)).andExpect(status().isOk());
    consultar("/api/verificacion/codigo/" + valido.toLowerCase()).andExpect(status().isOk());
    consultar("/api/verificacion/codigo/" + anulado)
        .andExpect(jsonPath("$.resultado").value("ANULADO"));
    consultar("/api/verificacion/codigo/DRA-2026-ZZZZZZ")
        .andExpect(jsonPath("$.resultado").value("NO_VALIDO"));
    consultar("/api/verificacion/" + "A".repeat(43))
        .andExpect(jsonPath("$.resultado").value("NO_VALIDO"));

    assertThat(despuesDe(antes))
        .extracting(f -> f.get("medio") + " " + f.get("resultado") + " " + f.get("codigo"))
        .containsExactly(
            "QR VALIDO " + valido,
            "CODIGO VALIDO " + valido,
            "CODIGO ANULADO " + anulado,
            "CODIGO NO_VALIDO null",
            "QR NO_VALIDO null");
  }

  @Test
  void unNoValidoDeUnDocumentoExistenteNoGuardaCualEra() throws Exception {
    DocumentosDePrueba d = new DocumentosDePrueba(mvc, jdbc, codificador, contrato);
    // Registrado, pero sin firmar: la verificación dice No válido.
    String pendiente = d.revisado(d.director(), d.area("ADMINISTRACION"));
    long antes = ultimoId();
    consultar("/api/verificacion/codigo/" + pendiente)
        .andExpect(jsonPath("$.resultado").value("NO_VALIDO"));
    assertThat(despuesDe(antes))
        .extracting(f -> f.get("resultado") + " " + f.get("codigo"))
        .containsExactly("NO_VALIDO null");
  }

  @Test
  void noSeGuardaNadaDeQuienConsulta() {
    assertThat(
            jdbc.queryForList(
                """
                SELECT column_name FROM information_schema.columns
                WHERE table_name = 'verificacion_publica' ORDER BY ordinal_position
                """,
                String.class))
        .containsExactly("id", "realizada_en", "medio", "resultado", "documento_id");
  }

  @Test
  void siLaBlockchainNoRespondeSeGuardaComoNoSePudoVerificar() throws Exception {
    DocumentosDePrueba d = new DocumentosDePrueba(mvc, jdbc, codificador, contrato);
    String codigo = d.firmado(d.director(), d.area("ADMINISTRACION"));
    long antes = ultimoId();
    contrato.caido = true;
    consultar("/api/verificacion/" + token(codigo)).andExpect(status().isServiceUnavailable());
    assertThat(despuesDe(antes))
        .extracting(f -> f.get("medio") + " " + f.get("resultado") + " " + f.get("codigo"))
        .containsExactly("QR NO_DISPONIBLE " + codigo);
  }

  @Test
  void niLasRechazadasPorElLimiteNiLaDescargaDelDocumentoCuentan() throws Exception {
    DocumentosDePrueba d = new DocumentosDePrueba(mvc, jdbc, codificador, contrato);
    String codigo = d.firmado(d.director(), d.area("ADMINISTRACION"));
    long antes = ultimoId();
    String ip = "10.51.0.1";
    for (int i = 0; i < 12; i++) {
      desde(ip, "/api/verificacion/codigo/DRA-2026-ZZZZZZ");
    }
    assertThat(despuesDe(antes)).hasSize(10);
    long despues = ultimoId();
    consultar("/api/verificacion/%s/documento".formatted(token(codigo))).andExpect(status().isOk());
    assertThat(despuesDe(despues)).isEmpty();
  }

  @Test
  void siNoSePuedeGuardarLaVerificacionRespondeIgual() throws Exception {
    DocumentosDePrueba d = new DocumentosDePrueba(mvc, jdbc, codificador, contrato);
    String codigo = d.firmado(d.director(), d.area("ADMINISTRACION"));
    jdbc.execute("ALTER TABLE verificacion_publica RENAME TO verificacion_publica_aparte");
    try {
      consultar("/api/verificacion/codigo/" + codigo)
          .andExpect(status().isOk())
          .andExpect(jsonPath("$.resultado").value("VALIDO"));
    } finally {
      jdbc.execute("ALTER TABLE verificacion_publica_aparte RENAME TO verificacion_publica");
    }
  }
}
