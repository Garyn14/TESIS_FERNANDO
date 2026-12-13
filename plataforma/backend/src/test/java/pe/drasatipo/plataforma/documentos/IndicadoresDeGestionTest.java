package pe.drasatipo.plataforma.documentos;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import pe.drasatipo.plataforma.ContenedoresDePrueba;
import pe.drasatipo.plataforma.indicadores.IndicadoresDeGestion;

/**
 * DRA-87 (E10): indicadores de gestión y tiempos, y DRA-88: los de las verificaciones públicas.
 * Cada prueba usa un área y un tipo propios, con documentos insertados en fechas conocidas de marzo
 * de 2025 (hora de Lima, UTC-5), y filtra por esa área para no mezclarse con los documentos de
 * otras pruebas.
 */
@SpringBootTest(properties = "plataforma.dni.clave-hmac=" + RegistroSolicitudDeParteTest.CLAVE_HMAC)
@AutoConfigureMockMvc
@Import(ContenedoresDePrueba.class)
class IndicadoresDeGestionTest {

  private static final AtomicInteger secuencia = new AtomicInteger();
  private static final ZoneOffset LIMA = ZoneOffset.ofHours(-5);
  private static final double HORA = 3600;

  @Autowired MockMvc mvc;
  @Autowired JdbcTemplate jdbc;
  @Autowired PasswordEncoder codificador;

  private MockHttpSession director;
  private short area;
  private short tipo;
  private String nombreArea;
  private long usuario;

  @BeforeEach
  void preparar() throws Exception {
    int n = secuencia.incrementAndGet();
    nombreArea = "Área de indicadores " + n + " " + System.nanoTime();
    area =
        jdbc.queryForObject(
            "INSERT INTO area (codigo, nombre) VALUES (?, ?) RETURNING id",
            Short.class,
            "IND" + n + "_" + (System.nanoTime() % 100000),
            nombreArea);
    tipo =
        jdbc.queryForObject(
            """
            INSERT INTO tipo_documento (codigo, nombre, titulo, origen, descripcion)
            VALUES (?, ?, 'CERTIFICADO', 'SOLICITUD_PARTE', 'Prueba de indicadores') RETURNING id
            """,
            Short.class,
            "IND_" + n + "_" + System.nanoTime(),
            "Tipo de indicadores " + n + " " + System.nanoTime());
    director = RegistroSolicitudDePartePrueba.sesion(mvc, jdbc, codificador, "DIRECTOR", null);
    usuario = jdbc.queryForObject("SELECT max(id) FROM usuario", Long.class);
  }

  /** Borra lo que creó la prueba, para no cambiar lo que ven las demás (la bandeja, las áreas). */
  @AfterEach
  void limpiar() {
    jdbc.update(
        "DELETE FROM verificacion_publica WHERE documento_id IN"
            + " (SELECT id FROM documento WHERE area_id = ?)",
        area);
    jdbc.update(
        "DELETE FROM documento_historial WHERE documento_id IN"
            + " (SELECT id FROM documento WHERE area_id = ?)",
        area);
    jdbc.update("DELETE FROM documento WHERE area_id = ?", area);
    jdbc.update("DELETE FROM tipo_documento WHERE id = ?", tipo);
    jdbc.update("DELETE FROM area WHERE id = ?", area);
  }

  private static OffsetDateTime marzo(int dia, int hora) {
    return OffsetDateTime.of(2025, 3, dia, hora, 0, 0, 0, LIMA);
  }

  /** Un documento del área de la prueba; los tiempos que no se dan quedan vacíos. */
  private long documento(
      String estado,
      OffsetDateTime registrado,
      OffsetDateTime revisado,
      OffsetDateTime firmado,
      OffsetDateTime corregido,
      OffsetDateTime anulado,
      Long reemplazaA) {
    int n = secuencia.incrementAndGet();
    String codigo = "IND%012d".formatted(n);
    boolean conPdf = firmado != null;
    return jdbc.queryForObject(
        """
        INSERT INTO documento (codigo, token_qr, tipo_documento_id, area_id, origen, estado,
            numero_expediente, nombres, apellidos, dni, dni_hmac, datos, texto, registrado_por,
            registrado_en, revisado_en, firmado_en, corregido_en, anulado_en, cid, hash_pdf,
            fecha_emision, transaccion, bloque, billetera_firmante, motivo, motivo_anulacion,
            transaccion_anulacion, bloque_anulacion, reemplaza_a, motivo_reemision)
        VALUES (?, ?, ?, ?, 'SOLICITUD_PARTE', ?, ?, 'Lucía', 'Paredes Quinto', '45829364',
            repeat('a', 64), '{}'::jsonb, 'texto', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
            ?, ?, ?, ?)
        RETURNING id
        """,
        Long.class,
        codigo,
        ("t" + n + "x".repeat(43)).substring(0, 43),
        tipo,
        area,
        estado,
        "EXP-IND-" + n,
        usuario,
        registrado,
        revisado,
        firmado,
        corregido,
        anulado,
        conPdf ? "cid" + n : null,
        conPdf ? "hash" + n : null,
        conPdf ? firmado.toLocalDate() : null,
        conPdf ? "0xtx" + n : null,
        conPdf ? 1L : null,
        conPdf ? "0xbilletera" : null,
        estado.equals("OBSERVADO") || estado.equals("RECHAZADO") ? "motivo" : null,
        anulado != null ? "motivo de anulación" : null,
        anulado != null ? "0xanulacion" + n : null,
        anulado != null ? 2L : null,
        reemplazaA,
        reemplazaA != null ? "motivo de reemisión" : null);
  }

  private long firmado(OffsetDateTime registrado, OffsetDateTime revisado, OffsetDateTime firma) {
    return documento("FIRMADO", registrado, revisado, firma, null, null, null);
  }

  private void evento(long documento, String evento, OffsetDateTime cuando) {
    jdbc.update(
        """
        INSERT INTO documento_historial (documento_id, evento, detalle, realizado_por, realizado_en)
        VALUES (?, ?, 'detalle', ?, ?)
        """,
        documento,
        evento,
        usuario,
        cuando);
  }

  private ResultActions pedir(MockHttpSession sesion, String consulta) throws Exception {
    return mvc.perform(get("/api/indicadores" + consulta).session(sesion));
  }

  private String marzoDelArea() {
    return "?desde=2025-03-01&hasta=2025-03-31&area=" + area;
  }

  private String json(String consulta) throws Exception {
    return pedir(director, consulta)
        .andExpect(status().isOk())
        .andReturn()
        .getResponse()
        .getContentAsString(StandardCharsets.UTF_8);
  }

  @Test
  void soloElDirectorYElAdministradorVenLosIndicadores() throws Exception {
    pedir(director, "").andExpect(status().isOk());
    var administrador =
        RegistroSolicitudDePartePrueba.sesion(mvc, jdbc, codificador, "ADMINISTRADOR", null);
    pedir(administrador, "").andExpect(status().isOk());
    mvc.perform(get("/api/indicadores/filtros").session(administrador))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.areas[?(@.nombre == '%s')]".formatted(nombreArea)).exists());

    for (var rol : List.of("AREA_ENCARGADA", "CONSULTA_INTERNA")) {
      var otro =
          RegistroSolicitudDePartePrueba.sesion(mvc, jdbc, codificador, rol, "DESARROLLO_AGRARIO");
      pedir(otro, "").andExpect(status().isForbidden());
      mvc.perform(get("/api/indicadores/filtros").session(otro)).andExpect(status().isForbidden());
    }
    mvc.perform(get("/api/indicadores")).andExpect(status().isUnauthorized());
  }

  @Test
  void sinFechasMuestraLosUltimos30DiasYValidaElPeriodo() throws Exception {
    LocalDate hoy = LocalDate.now(java.time.ZoneId.of("America/Lima"));
    pedir(director, "?area=" + area)
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.periodo.hasta").value(hoy.toString()))
        .andExpect(jsonPath("$.periodo.desde").value(hoy.minusDays(29).toString()))
        .andExpect(jsonPath("$.periodo.anteriorHasta").value(hoy.minusDays(30).toString()))
        .andExpect(jsonPath("$.volumen.agrupacion").value("SEMANA"));

    pedir(director, "?desde=2025-03-31&hasta=2025-03-01")
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.campos.desde").value(IndicadoresDeGestion.DESDE_DESPUES));
    pedir(director, "?desde=2020-01-01&hasta=2025-03-01")
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.campos.desde").value(IndicadoresDeGestion.MUY_LARGO));
  }

  @Test
  void elResumenCuentaElPeriodoLoCompararConElAnteriorYMuestraLaFotoDelMomento() throws Exception {
    // Marzo: dos emitidos, uno de ellos anulado en marzo, y una reemisión registrada en marzo.
    firmado(marzo(3, 9), marzo(3, 10), marzo(4, 9));
    long anulado =
        documento("ANULADO", marzo(5, 9), marzo(5, 10), marzo(6, 9), null, marzo(20, 9), null);
    documento("PENDIENTE", marzo(21, 9), null, null, null, null, anulado);
    // El periodo anterior (29/01 al 28/02): un emitido.
    firmado(
        OffsetDateTime.of(2025, 2, 10, 9, 0, 0, 0, LIMA),
        OffsetDateTime.of(2025, 2, 10, 10, 0, 0, 0, LIMA),
        OffsetDateTime.of(2025, 2, 11, 9, 0, 0, 0, LIMA));
    // Fuera de los dos periodos: no cuenta.
    firmado(
        OffsetDateTime.of(2025, 4, 2, 9, 0, 0, 0, LIMA),
        OffsetDateTime.of(2025, 4, 2, 10, 0, 0, 0, LIMA),
        OffsetDateTime.of(2025, 4, 3, 9, 0, 0, 0, LIMA));
    // La foto del momento: otro pendiente y un observado, aunque sean de otro año.
    documento(
        "PENDIENTE", OffsetDateTime.of(2024, 1, 2, 9, 0, 0, 0, LIMA), null, null, null, null, null);
    documento(
        "OBSERVADO",
        OffsetDateTime.of(2024, 1, 2, 9, 0, 0, 0, LIMA),
        OffsetDateTime.of(2024, 1, 2, 10, 0, 0, 0, LIMA),
        null,
        null,
        null,
        null);

    pedir(director, marzoDelArea())
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.periodo.anteriorDesde").value("2025-01-29"))
        .andExpect(jsonPath("$.periodo.anteriorHasta").value("2025-02-28"))
        .andExpect(jsonPath("$.resumen.emitidos.actual").value(2))
        .andExpect(jsonPath("$.resumen.emitidos.anterior").value(1))
        .andExpect(jsonPath("$.resumen.anulados.actual").value(1))
        .andExpect(jsonPath("$.resumen.anulados.anterior").value(0))
        .andExpect(jsonPath("$.resumen.reemitidos.actual").value(1))
        .andExpect(jsonPath("$.resumen.pendientesDeRevision").value(2))
        .andExpect(jsonPath("$.resumen.observadosPorCorregir").value(1));
  }

  @Test
  void losTiemposSonLaMedianaYEl90PorCientoDeCadaTramo() throws Exception {
    // Registro → revisión de 1, 2 y 10 horas; revisión → firma de 1 día en todos.
    firmado(marzo(3, 8), marzo(3, 9), marzo(4, 9));
    firmado(marzo(3, 8), marzo(3, 10), marzo(4, 10));
    firmado(marzo(3, 8), marzo(3, 18), marzo(4, 18));
    // Un observado que se corrigió 3 horas después, y otro 5 horas después.
    long observado =
        documento("PENDIENTE", marzo(10, 8), marzo(10, 9), null, marzo(10, 13), null, null);
    evento(observado, "OBSERVADO", marzo(10, 10));
    evento(observado, "CORREGIDO", marzo(10, 13));
    long otro = documento("PENDIENTE", marzo(11, 8), marzo(11, 9), null, marzo(11, 15), null, null);
    evento(otro, "OBSERVADO", marzo(11, 10));
    evento(otro, "CORREGIDO", marzo(11, 15));

    String respuesta = json(marzoDelArea());
    Map<String, Object> tiempos = JsonPath.read(respuesta, "$.tiempos");
    assertTramo(tiempos, "registroARevision", 2 * HORA, 8.4 * HORA, 3);
    assertTramo(tiempos, "revisionAFirma", 24 * HORA, 24 * HORA, 3);
    assertTramo(tiempos, "total", 26 * HORA, 32.4 * HORA, 3);
    assertTramo(tiempos, "observadoACorregido", 4 * HORA, 4.8 * HORA, 2);

    List<Map<String, Object>> porArea = JsonPath.read(respuesta, "$.tiemposPorArea");
    assertThat(porArea).hasSize(1);
    assertThat(porArea.get(0)).containsEntry("area", nombreArea);
    @SuppressWarnings("unchecked")
    var delArea = (Map<String, Object>) porArea.get(0).get("tiempos");
    assertTramo(delArea, "total", 26 * HORA, 32.4 * HORA, 3);
  }

  @Test
  void sinDocumentosLosTiemposQuedanVacios() throws Exception {
    pedir(director, marzoDelArea())
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.tiempos.total.cantidad").value(0))
        .andExpect(jsonPath("$.tiempos.total.mediana").doesNotExist())
        .andExpect(jsonPath("$.tiemposPorArea.length()").value(0))
        .andExpect(jsonPath("$.resumen.emitidos.actual").value(0));
  }

  @SuppressWarnings("unchecked")
  private static void assertTramo(
      Map<String, Object> tiempos, String nombre, double mediana, double p90, int cantidad) {
    var tramo = (Map<String, Object>) tiempos.get(nombre);
    assertThat(((Number) tramo.get("mediana")).doubleValue()).isCloseTo(mediana, within(1.0));
    assertThat(((Number) tramo.get("p90")).doubleValue()).isCloseTo(p90, within(1.0));
    assertThat(((Number) tramo.get("cantidad")).intValue()).isEqualTo(cantidad);
  }

  @Test
  void enEsperaMuestraLosPendientesMasAntiguosSinDatosDelBeneficiario() throws Exception {
    for (int dia = 1; dia <= 12; dia++) {
      documento("PENDIENTE", marzo(dia, 9), null, null, null, null, null);
    }
    // Registrado el 1 de marzo pero corregido el 28: espera desde la corrección.
    documento("PENDIENTE", marzo(1, 8), marzo(1, 9), null, marzo(28, 9), null, null);
    documento("FIRMADO", marzo(1, 7), marzo(1, 8), marzo(2, 9), null, null, null);

    String respuesta = json(marzoDelArea());
    List<Map<String, Object>> espera = JsonPath.read(respuesta, "$.enEspera");
    assertThat(espera).hasSize(10);
    assertThat(espera.get(0).get("esperaDesde").toString()).startsWith("2025-03-01T14:00");
    assertThat(espera.get(9).get("esperaDesde").toString()).startsWith("2025-03-10T14:00");
    assertThat(espera.get(0)).containsKeys("codigo", "area", "tipo");
    assertThat(respuesta)
        .doesNotContain("45829364")
        .doesNotContain("Lucía")
        .doesNotContain("Paredes");
  }

  @Test
  void laCalidadCuentaLosRegistradosDelPeriodoPorAreaYPorTipo() throws Exception {
    long observado = documento("PENDIENTE", marzo(2, 9), marzo(2, 10), null, null, null, null);
    evento(observado, "OBSERVADO", marzo(2, 11));
    long rechazado = documento("RECHAZADO", marzo(3, 9), marzo(3, 10), null, null, null, null);
    evento(rechazado, "RECHAZADO", marzo(3, 11));
    long anulado =
        documento("ANULADO", marzo(4, 9), marzo(4, 10), marzo(5, 9), null, marzo(6, 9), null);
    long reemitido = firmado(marzo(7, 9), marzo(7, 10), marzo(8, 9));
    evento(reemitido, "REEMISION_SOLICITADA", marzo(9, 9));
    // Registrado en febrero: no cuenta, aunque se anule en marzo.
    documento(
        "ANULADO",
        OffsetDateTime.of(2025, 2, 10, 9, 0, 0, 0, LIMA),
        OffsetDateTime.of(2025, 2, 10, 10, 0, 0, 0, LIMA),
        OffsetDateTime.of(2025, 2, 11, 9, 0, 0, 0, LIMA),
        null,
        marzo(10, 9),
        null);

    String respuesta = json(marzoDelArea());
    for (String bloque : List.of("$.calidadPorArea", "$.calidadPorTipo")) {
      List<Map<String, Object>> filas = JsonPath.read(respuesta, bloque);
      assertThat(filas).hasSize(1);
      assertThat(filas.get(0))
          .containsEntry("registrados", 4)
          .containsEntry("observados", 1)
          .containsEntry("rechazados", 1)
          .containsEntry("anulados", 1)
          .containsEntry("reemitidos", 1);
    }
    assertThat((String) JsonPath.read(respuesta, "$.calidadPorArea[0].nombre"))
        .isEqualTo(nombreArea);
    assertThat(anulado).isPositive();
  }

  @Test
  void elVolumenVaPorSemanaConLasSemanasVaciasYPorMesEnPeriodosLargos() throws Exception {
    // El 1 de marzo de 2025 fue sábado: la primera barra empieza el lunes 24 de febrero.
    firmado(marzo(3, 8), marzo(3, 9), marzo(4, 9));
    firmado(marzo(3, 8), marzo(3, 9), marzo(5, 9));
    firmado(marzo(3, 8), marzo(3, 9), marzo(20, 9));

    String respuesta = json(marzoDelArea());
    List<Map<String, Object>> barras = JsonPath.read(respuesta, "$.volumen.barras");
    assertThat(barras)
        .extracting(b -> b.get("inicio"))
        .containsExactly(
            "2025-02-24", "2025-03-03", "2025-03-10", "2025-03-17", "2025-03-24", "2025-03-31");
    assertThat(barras).extracting(b -> b.get("total")).containsExactly(0, 2, 0, 1, 0, 0);
    assertThat(
            JsonPath.<Integer>read(
                respuesta, "$.volumen.barras[1].porArea['%s']".formatted(nombreArea)))
        .isEqualTo(2);

    String anual = json("?desde=2025-01-01&hasta=2025-06-30&area=" + area);
    assertThat(JsonPath.<String>read(anual, "$.volumen.agrupacion")).isEqualTo("MES");
    List<Map<String, Object>> meses = JsonPath.read(anual, "$.volumen.barras");
    assertThat(meses).hasSize(6);
    assertThat(meses.get(2)).containsEntry("inicio", "2025-03-01").containsEntry("total", 3);
  }

  @Test
  void elFiltroPorTipoDejaFueraLosDeOtroTipo() throws Exception {
    firmado(marzo(3, 8), marzo(3, 9), marzo(4, 9));
    short otroTipo =
        jdbc.queryForObject(
            "SELECT id FROM tipo_documento WHERE id <> ? ORDER BY id LIMIT 1", Short.class, tipo);
    pedir(director, marzoDelArea() + "&tipo=" + tipo)
        .andExpect(jsonPath("$.resumen.emitidos.actual").value(1));
    pedir(director, marzoDelArea() + "&tipo=" + otroTipo)
        .andExpect(jsonPath("$.resumen.emitidos.actual").value(0));
  }

  @Test
  void respondeEnMenosDeDosSegundosCon10000Documentos() throws Exception {
    long base = secuencia.addAndGet(20000);
    jdbc.update(
        """
        INSERT INTO documento (codigo, token_qr, tipo_documento_id, area_id, origen, estado,
            numero_expediente, nombres, apellidos, dni, dni_hmac, datos, texto, registrado_por,
            registrado_en, revisado_en, firmado_en, cid, hash_pdf, fecha_emision, transaccion,
            bloque, billetera_firmante)
        SELECT 'R' || lpad((? + n)::text, 12, '0'), rpad('r' || (? + n), 43, 'x'), ?, ?,
            'SOLICITUD_PARTE', 'FIRMADO', 'EXP-R-' || (? + n), 'Lucía', 'Paredes', '45829364',
            repeat('a', 64), '{}'::jsonb, 'texto', ?,
            ts, ts + interval '3 hours', ts + interval '1 day', 'cid' || n, 'hash' || n,
            (ts + interval '1 day')::date, '0xtx' || n, 1, '0xbilletera'
        FROM generate_series(1, 10000) AS n,
             LATERAL (SELECT timestamptz '2025-01-01 09:00-05' + (n % 300) * interval '1 day') t(ts)
        """,
        base, base, tipo, area, base, usuario);
    jdbc.execute("ANALYZE documento");

    String consulta = "?desde=2025-01-01&hasta=2025-12-31&area=" + area;
    json(consulta);
    long inicio = System.nanoTime();
    String respuesta = json(consulta);
    long milisegundos = (System.nanoTime() - inicio) / 1_000_000;

    assertThat(JsonPath.<Integer>read(respuesta, "$.resumen.emitidos.actual")).isEqualTo(10000);
    assertThat(milisegundos).isLessThan(2000);
  }

  /** DRA-88: una verificación del portal en una fecha conocida. */
  private void verificacion(String medio, String resultado, Long documento, OffsetDateTime cuando) {
    jdbc.update(
        "INSERT INTO verificacion_publica (realizada_en, medio, resultado, documento_id)"
            + " VALUES (?, ?, ?, ?)",
        cuando,
        medio,
        resultado,
        documento);
  }

  @Test
  void lasVerificacionesSeCuentanPorMedioResultadoYTipoFrenteAlPeriodoAnterior() throws Exception {
    long documento = firmado(marzo(3, 8), marzo(3, 9), marzo(4, 9));
    for (int dia : new int[] {5, 6, 20}) {
      verificacion("QR", "VALIDO", documento, marzo(dia, 10));
    }
    verificacion("CODIGO", "ANULADO", documento, marzo(21, 10));
    verificacion("CODIGO", "VENCIDO", documento, marzo(22, 10));
    verificacion("QR", "NO_DISPONIBLE", documento, marzo(23, 10));
    // En el periodo anterior (del 29/01 al 28/02) y fuera de los dos periodos.
    verificacion("QR", "VALIDO", documento, OffsetDateTime.of(2025, 2, 10, 10, 0, 0, 0, LIMA));
    verificacion("QR", "VALIDO", documento, OffsetDateTime.of(2025, 4, 1, 0, 0, 0, 0, LIMA));

    String respuesta = json(marzoDelArea());
    Map<String, Object> v = JsonPath.read(respuesta, "$.verificaciones");
    assertThat(JsonPath.<Integer>read(respuesta, "$.verificaciones.total.actual")).isEqualTo(6);
    assertThat(JsonPath.<Integer>read(respuesta, "$.verificaciones.total.anterior")).isEqualTo(1);
    assertThat(v).containsEntry("porQr", 4).containsEntry("porCodigo", 2);
    Map<String, Integer> porResultado = JsonPath.read(respuesta, "$.verificaciones.porResultado");
    assertThat(porResultado)
        .containsExactly(
            Map.entry("VALIDO", 3),
            Map.entry("ANULADO", 1),
            Map.entry("VENCIDO", 1),
            Map.entry("NO_VALIDO", 0),
            Map.entry("NO_DISPONIBLE", 1));
    String nombreDelTipo =
        jdbc.queryForObject("SELECT nombre FROM tipo_documento WHERE id = ?", String.class, tipo);
    assertThat(JsonPath.<List<Map<String, Object>>>read(respuesta, "$.verificaciones.porTipo"))
        .containsExactly(Map.of("nombre", nombreDelTipo, "cantidad", 6));
    // Por semana, desde el lunes 24/02: 2 la del 03/03, 1 la del 17/03 y 3 la del 17/03 al 23/03.
    List<Map<String, Object>> barras = JsonPath.read(respuesta, "$.verificaciones.volumen.barras");
    assertThat(barras)
        .extracting(b -> b.get("inicio") + "=" + b.get("total"))
        .containsExactly(
            "2025-02-24=0",
            "2025-03-03=2",
            "2025-03-10=0",
            "2025-03-17=4",
            "2025-03-24=0",
            "2025-03-31=0");
  }

  @Test
  void lasNoValidasSoloSeCuentanSinFiltroDeAreaNiDeTipo() throws Exception {
    // Un día de 2023 que ninguna otra prueba usa.
    OffsetDateTime dia = OffsetDateTime.of(2023, 6, 14, 10, 0, 0, 0, LIMA);
    long documento = firmado(marzo(3, 8), marzo(3, 9), marzo(4, 9));
    verificacion("QR", "VALIDO", documento, dia);
    verificacion("CODIGO", "NO_VALIDO", null, dia);
    verificacion("CODIGO", "NO_VALIDO", null, dia.plusHours(1));
    try {
      String todas = json("?desde=2023-06-14&hasta=2023-06-14");
      assertThat(JsonPath.<Integer>read(todas, "$.verificaciones.total.actual")).isEqualTo(3);
      assertThat(JsonPath.<Integer>read(todas, "$.verificaciones.porResultado.NO_VALIDO"))
          .isEqualTo(2);
      // Sin documento, una No válida no tiene tipo: no aparece entre los tipos verificados.
      assertThat(JsonPath.<List<Object>>read(todas, "$.verificaciones.porTipo")).hasSize(1);

      String delArea = json("?desde=2023-06-14&hasta=2023-06-14&area=" + area);
      assertThat(JsonPath.<Integer>read(delArea, "$.verificaciones.total.actual")).isEqualTo(1);
      assertThat(JsonPath.<Integer>read(delArea, "$.verificaciones.porResultado.NO_VALIDO"))
          .isZero();
      String delTipo = json("?desde=2023-06-14&hasta=2023-06-14&tipo=" + tipo);
      assertThat(JsonPath.<Integer>read(delTipo, "$.verificaciones.total.actual")).isEqualTo(1);
    } finally {
      jdbc.update(
          "DELETE FROM verificacion_publica WHERE documento_id IS NULL"
              + " AND realizada_en >= ? AND realizada_en < ?",
          dia.minusHours(10),
          dia.plusHours(14));
    }
  }
}
