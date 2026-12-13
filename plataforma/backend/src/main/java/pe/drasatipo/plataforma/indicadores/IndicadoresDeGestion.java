package pe.drasatipo.plataforma.indicadores;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Types;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.temporal.ChronoUnit;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.drasatipo.plataforma.comun.DatosInvalidosException;
import pe.drasatipo.plataforma.config.RelojConfig;
import pe.drasatipo.plataforma.indicadores.Indicadores.Agrupacion;
import pe.drasatipo.plataforma.indicadores.Indicadores.Barra;
import pe.drasatipo.plataforma.indicadores.Indicadores.Calidad;
import pe.drasatipo.plataforma.indicadores.Indicadores.Cifra;
import pe.drasatipo.plataforma.indicadores.Indicadores.Conteo;
import pe.drasatipo.plataforma.indicadores.Indicadores.EnEspera;
import pe.drasatipo.plataforma.indicadores.Indicadores.Periodo;
import pe.drasatipo.plataforma.indicadores.Indicadores.Resumen;
import pe.drasatipo.plataforma.indicadores.Indicadores.Tiempos;
import pe.drasatipo.plataforma.indicadores.Indicadores.TiemposDeArea;
import pe.drasatipo.plataforma.indicadores.Indicadores.Tramo;
import pe.drasatipo.plataforma.indicadores.Indicadores.Verificaciones;
import pe.drasatipo.plataforma.indicadores.Indicadores.Volumen;
import pe.drasatipo.plataforma.indicadores.IndicadoresController.Filtros;
import pe.drasatipo.plataforma.indicadores.IndicadoresController.Opcion;

/**
 * DRA-87: calcula los indicadores con consultas de agregación sobre {@code documento} y {@code
 * documento_historial}, sin guardar nada nuevo. DRA-88 agrega las verificaciones del portal público
 * ({@code verificacion_publica}).
 *
 * <p>Los tiempos de cada documento salen de sus columnas: registro ({@code registrado_en}), primera
 * revisión del Director ({@code revisado_en}) y firma leída en la blockchain ({@code firmado_en}).
 * "Revisión → firma" incluye, si lo hubo, el tiempo de corrección de un observado, así que los dos
 * tramos suman el total. "Observado → corregido" sale del historial: cada corrección, contra la
 * observación anterior del mismo documento.
 *
 * <p>Se usan la mediana y el 90 % ({@code percentile_cont}) y no el promedio, que un solo documento
 * olvidado distorsiona.
 */
@Service
public class IndicadoresDeGestion {

  /** Días por defecto: los últimos 30, con hoy. */
  static final int DIAS_POR_DEFECTO = 30;

  /** Hasta unos tres años por consulta. */
  static final int DIAS_MAXIMOS = 1100;

  /** Desde este largo, las barras de volumen van por mes y no por semana. */
  static final int DIAS_POR_SEMANA_MAXIMO = 92;

  static final int EN_ESPERA_MAXIMO = 10;

  public static final String DESDE_DESPUES =
      "La fecha inicial debe ser anterior o igual a la final.";
  public static final String MUY_LARGO = "El periodo puede ser de hasta 3 años.";

  private final NamedParameterJdbcTemplate jdbc;
  private final Clock reloj;

  public IndicadoresDeGestion(NamedParameterJdbcTemplate jdbc, Clock reloj) {
    this.jdbc = jdbc;
    this.reloj = reloj;
  }

  /**
   * El área y el tipo elegidos. Las consultas son texto fijo (sin armar SQL): cada una filtra con
   * {@code (:area IS NULL OR d.area_id = :area)}, y lo mismo con el tipo.
   */
  private record Filtro(Short area, Short tipo) {

    MapSqlParameterSource parametros() {
      return new MapSqlParameterSource()
          .addValue("area", area, Types.SMALLINT)
          .addValue("tipo", tipo, Types.SMALLINT);
    }

    MapSqlParameterSource entre(OffsetDateTime inicio, OffsetDateTime fin) {
      return parametros().addValue("ini", inicio).addValue("fin", fin);
    }
  }

  private static OffsetDateTime inicioDe(LocalDate dia) {
    return dia.atStartOfDay(RelojConfig.LIMA).toOffsetDateTime();
  }

  @Transactional(readOnly = true)
  public Indicadores calcular(LocalDate desde, LocalDate hasta, Short area, Short tipo) {
    LocalDate fin = hasta != null ? hasta : LocalDate.now(reloj);
    LocalDate inicio = desde != null ? desde : fin.minusDays(DIAS_POR_DEFECTO - 1L);
    if (inicio.isAfter(fin)) {
      throw new DatosInvalidosException(Map.of("desde", DESDE_DESPUES));
    }
    long dias = ChronoUnit.DAYS.between(inicio, fin) + 1;
    if (dias > DIAS_MAXIMOS) {
      throw new DatosInvalidosException(Map.of("desde", MUY_LARGO));
    }
    var periodo = new Periodo(inicio, fin, inicio.minusDays(dias), inicio.minusDays(1));
    var filtro = new Filtro(area, tipo);
    OffsetDateTime ini = inicioDe(inicio);
    OffsetDateTime finExclusivo = inicioDe(fin.plusDays(1));

    Map<String, Tiempos> tiempos = tiempos(filtro, ini, finExclusivo);
    List<TiemposDeArea> porArea = new ArrayList<>();
    tiempos.forEach((nombre, t) -> {
      if (nombre != null) {
        porArea.add(new TiemposDeArea(nombre, t));
      }
    });
    Tiempos generales = tiempos.getOrDefault(null, Tiempos.VACIOS);

    List<Calidad> calidadPorArea = new ArrayList<>();
    List<Calidad> calidadPorTipo = new ArrayList<>();
    calidad(filtro, ini, finExclusivo, calidadPorArea, calidadPorTipo);

    return new Indicadores(
        periodo,
        resumen(filtro, ini, finExclusivo, inicioDe(periodo.anteriorDesde())),
        generales,
        porArea,
        enEspera(filtro),
        calidadPorArea,
        calidadPorTipo,
        volumen(filtro, inicio, fin, dias),
        verificaciones(filtro, inicio, fin, dias, inicioDe(periodo.anteriorDesde())));
  }

  /** Bloque 1: las cifras del periodo y del anterior, y la foto del momento. */
  private Resumen resumen(
      Filtro filtro, OffsetDateTime ini, OffsetDateTime fin, OffsetDateTime anteriorIni) {
    long[] actual = cifras(filtro.entre(ini, fin));
    long[] anterior = cifras(filtro.entre(anteriorIni, ini));
    long[] foto =
        jdbc.queryForObject(
            """
            SELECT count(*) FILTER (WHERE d.estado = 'PENDIENTE') AS pendientes,
                   count(*) FILTER (WHERE d.estado = 'OBSERVADO') AS observados
            FROM documento d
            WHERE (CAST(:area AS smallint) IS NULL OR d.area_id = :area)
              AND (CAST(:tipo AS smallint) IS NULL OR d.tipo_documento_id = :tipo)
            """,
            filtro.parametros(),
            (rs, i) -> new long[] {rs.getLong("pendientes"), rs.getLong("observados")});
    return new Resumen(
        new Cifra(actual[0], anterior[0]),
        new Cifra(actual[1], anterior[1]),
        new Cifra(actual[2], anterior[2]),
        foto[0],
        foto[1]);
  }

  private long[] cifras(MapSqlParameterSource parametros) {
    return jdbc.queryForObject(
        """
        SELECT
          count(*) FILTER (WHERE d.firmado_en >= :ini AND d.firmado_en < :fin) AS emitidos,
          count(*) FILTER (WHERE d.anulado_en >= :ini AND d.anulado_en < :fin) AS anulados,
          count(*) FILTER (WHERE d.reemplaza_a IS NOT NULL
                             AND d.registrado_en >= :ini AND d.registrado_en < :fin) AS reemitidos
        FROM documento d
        WHERE (CAST(:area AS smallint) IS NULL OR d.area_id = :area)
          AND (CAST(:tipo AS smallint) IS NULL OR d.tipo_documento_id = :tipo)
        """,
        parametros,
        (rs, i) ->
            new long[] {rs.getLong("emitidos"), rs.getLong("anulados"), rs.getLong("reemitidos")});
  }

  /**
   * Un tramo leído de sus columnas {@code <prefijo>_med}, {@code _p90} (en segundos) y {@code _n}.
   */
  private static Tramo tramo(ResultSet rs, String prefijo) throws SQLException {
    long cantidad = rs.getLong(prefijo + "_n");
    if (cantidad == 0) {
      return Tramo.VACIO;
    }
    return new Tramo(rs.getDouble(prefijo + "_med"), rs.getDouble(prefijo + "_p90"), cantidad);
  }

  /**
   * Bloque 2: los tiempos de todas las áreas (clave null) y de cada área. Una consulta para los
   * firmados del periodo y otra para las correcciones del periodo.
   */
  private Map<String, Tiempos> tiempos(Filtro filtro, OffsetDateTime ini, OffsetDateTime fin) {
    Map<String, Tramo[]> firmas = new LinkedHashMap<>();
    jdbc.query(
        """
        WITH firma AS (
          SELECT d.area_id, d.revisado_en - d.registrado_en AS rr,
                 d.firmado_en - d.revisado_en AS rf, d.firmado_en - d.registrado_en AS tt
          FROM documento d
          WHERE d.firmado_en >= :ini AND d.firmado_en < :fin
            AND (CAST(:area AS smallint) IS NULL OR d.area_id = :area)
            AND (CAST(:tipo AS smallint) IS NULL OR d.tipo_documento_id = :tipo)
        )
        SELECT CASE WHEN GROUPING(a.nombre) = 1 THEN NULL ELSE a.nombre END AS area,
          extract(epoch FROM percentile_cont(0.5) WITHIN GROUP (ORDER BY f.rr))::float8 AS rr_med,
          extract(epoch FROM percentile_cont(0.9) WITHIN GROUP (ORDER BY f.rr))::float8 AS rr_p90,
          count(f.rr) AS rr_n,
          extract(epoch FROM percentile_cont(0.5) WITHIN GROUP (ORDER BY f.rf))::float8 AS rf_med,
          extract(epoch FROM percentile_cont(0.9) WITHIN GROUP (ORDER BY f.rf))::float8 AS rf_p90,
          count(f.rf) AS rf_n,
          extract(epoch FROM percentile_cont(0.5) WITHIN GROUP (ORDER BY f.tt))::float8 AS tt_med,
          extract(epoch FROM percentile_cont(0.9) WITHIN GROUP (ORDER BY f.tt))::float8 AS tt_p90,
          count(f.tt) AS tt_n
        FROM firma f JOIN area a ON a.id = f.area_id
        GROUP BY GROUPING SETS ((a.nombre), ()) ORDER BY a.nombre NULLS FIRST
        """,
        filtro.entre(ini, fin),
        rs -> {
          firmas.put(
              rs.getString("area"),
              new Tramo[] {tramo(rs, "rr"), tramo(rs, "rf"), tramo(rs, "tt")});
        });
    Map<String, Tramo> correcciones = new LinkedHashMap<>();
    jdbc.query(
        """
        WITH correccion AS (
          SELECT d.area_id,
                 c.realizado_en - (SELECT max(o.realizado_en) FROM documento_historial o
                                   WHERE o.documento_id = c.documento_id
                                     AND o.evento = 'OBSERVADO'
                                     AND o.realizado_en <= c.realizado_en) AS demora
          FROM documento_historial c JOIN documento d ON d.id = c.documento_id
          WHERE c.evento = 'CORREGIDO' AND c.realizado_en >= :ini AND c.realizado_en < :fin
            AND (CAST(:area AS smallint) IS NULL OR d.area_id = :area)
            AND (CAST(:tipo AS smallint) IS NULL OR d.tipo_documento_id = :tipo)
        )
        SELECT CASE WHEN GROUPING(a.nombre) = 1 THEN NULL ELSE a.nombre END AS area,
          extract(epoch FROM percentile_cont(0.5) WITHIN GROUP (ORDER BY x.demora))::float8 AS oc_med,
          extract(epoch FROM percentile_cont(0.9) WITHIN GROUP (ORDER BY x.demora))::float8 AS oc_p90,
          count(x.demora) AS oc_n
        FROM correccion x JOIN area a ON a.id = x.area_id
        GROUP BY GROUPING SETS ((a.nombre), ()) ORDER BY a.nombre NULLS FIRST
        """,
        filtro.entre(ini, fin),
        rs -> {
          correcciones.put(rs.getString("area"), tramo(rs, "oc"));
        });

    Map<String, Tiempos> resultado = new TreeMap<>(Comparator.nullsFirst(String::compareTo));
    for (String area : firmas.keySet()) {
      resultado.put(area, null);
    }
    for (String area : correcciones.keySet()) {
      resultado.put(area, null);
    }
    resultado.replaceAll((area, vacio) -> {
      Tramo[] f = firmas.getOrDefault(area, new Tramo[] {Tramo.VACIO, Tramo.VACIO, Tramo.VACIO});
      return new Tiempos(f[0], f[1], f[2], correcciones.getOrDefault(area, Tramo.VACIO));
    });
    return resultado;
  }

  /** Los pendientes de revisión que más esperan; un corregido espera desde su corrección. */
  private List<EnEspera> enEspera(Filtro filtro) {
    return jdbc.query(
        """
        SELECT d.codigo, a.nombre AS area, t.nombre AS tipo,
               coalesce(d.corregido_en, d.registrado_en) AS desde
        FROM documento d
        JOIN area a ON a.id = d.area_id
        JOIN tipo_documento t ON t.id = d.tipo_documento_id
        WHERE d.estado = 'PENDIENTE'
          AND (CAST(:area AS smallint) IS NULL OR d.area_id = :area)
          AND (CAST(:tipo AS smallint) IS NULL OR d.tipo_documento_id = :tipo)
        ORDER BY desde, d.id LIMIT :limite
        """,
        filtro.parametros().addValue("limite", EN_ESPERA_MAXIMO),
        (rs, i) ->
            new EnEspera(
                rs.getString("codigo"),
                rs.getString("area"),
                rs.getString("tipo"),
                rs.getObject("desde", OffsetDateTime.class)));
  }

  /** Bloque 3: de los registrados en el periodo, por área y por tipo. */
  private void calidad(
      Filtro filtro,
      OffsetDateTime ini,
      OffsetDateTime fin,
      List<Calidad> porArea,
      List<Calidad> porTipo) {
    jdbc.query(
        """
        WITH registrado AS (
          SELECT d.area_id, d.tipo_documento_id, d.anulado_en IS NOT NULL AS anulado,
                 EXISTS (SELECT 1 FROM documento_historial h
                         WHERE h.documento_id = d.id AND h.evento = 'OBSERVADO') AS observado,
                 EXISTS (SELECT 1 FROM documento_historial h
                         WHERE h.documento_id = d.id AND h.evento = 'RECHAZADO') AS rechazado,
                 EXISTS (SELECT 1 FROM documento_historial h
                         WHERE h.documento_id = d.id
                           AND h.evento = 'REEMISION_SOLICITADA') AS reemitido
          FROM documento d
          WHERE d.registrado_en >= :ini AND d.registrado_en < :fin
            AND (CAST(:area AS smallint) IS NULL OR d.area_id = :area)
            AND (CAST(:tipo AS smallint) IS NULL OR d.tipo_documento_id = :tipo)
        )
        SELECT GROUPING(a.nombre) AS por_tipo, a.nombre AS area, t.nombre AS tipo,
               count(*) AS registrados,
               count(*) FILTER (WHERE r.observado) AS observados,
               count(*) FILTER (WHERE r.rechazado) AS rechazados,
               count(*) FILTER (WHERE r.anulado) AS anulados,
               count(*) FILTER (WHERE r.reemitido) AS reemitidos
        FROM registrado r
        JOIN area a ON a.id = r.area_id
        JOIN tipo_documento t ON t.id = r.tipo_documento_id
        GROUP BY GROUPING SETS ((a.nombre), (t.nombre))
        ORDER BY 1, 2, 3
        """,
        filtro.entre(ini, fin),
        rs -> {
          boolean deTipo = rs.getInt("por_tipo") == 1;
          var fila =
              new Calidad(
                  rs.getString(deTipo ? "tipo" : "area"),
                  rs.getLong("registrados"),
                  rs.getLong("observados"),
                  rs.getLong("rechazados"),
                  rs.getLong("anulados"),
                  rs.getLong("reemitidos"));
          (deTipo ? porTipo : porArea).add(fila);
        });
  }

  private static Agrupacion agrupacion(long dias) {
    return dias > DIAS_POR_SEMANA_MAXIMO ? Agrupacion.MES : Agrupacion.SEMANA;
  }

  private static String unidad(Agrupacion agrupacion) {
    return agrupacion == Agrupacion.MES ? "month" : "week";
  }

  /** Las barras del periodo, vacías: por semana (desde el lunes) o por mes. */
  private static Map<LocalDate, Barra> barrasVacias(
      Agrupacion agrupacion, LocalDate desde, LocalDate hasta) {
    Map<LocalDate, Barra> barras = new LinkedHashMap<>();
    LocalDate inicio =
        agrupacion == Agrupacion.MES
            ? desde.withDayOfMonth(1)
            : desde.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
    for (LocalDate b = inicio;
        !b.isAfter(hasta);
        b = agrupacion == Agrupacion.MES ? b.plusMonths(1) : b.plusWeeks(1)) {
      barras.put(b, new Barra(b, 0, new TreeMap<>(), new TreeMap<>()));
    }
    return barras;
  }

  /** Bloque 4: los emitidos por semana (desde el lunes) o por mes, con las barras vacías. */
  private Volumen volumen(Filtro filtro, LocalDate desde, LocalDate hasta, long dias) {
    var agrupacion = agrupacion(dias);
    Map<LocalDate, Barra> barras = barrasVacias(agrupacion, desde, hasta);
    jdbc.query(
        """
        SELECT date_trunc(:unidad, d.firmado_en AT TIME ZONE 'America/Lima')::date AS inicio,
               a.nombre AS area, t.nombre AS tipo, count(*) AS cantidad
        FROM documento d
        JOIN area a ON a.id = d.area_id
        JOIN tipo_documento t ON t.id = d.tipo_documento_id
        WHERE d.firmado_en >= :ini AND d.firmado_en < :fin
          AND (CAST(:area AS smallint) IS NULL OR d.area_id = :area)
          AND (CAST(:tipo AS smallint) IS NULL OR d.tipo_documento_id = :tipo)
        GROUP BY 1, 2, 3
        """,
        filtro
            .entre(inicioDe(desde), inicioDe(hasta.plusDays(1)))
            .addValue("unidad", unidad(agrupacion)),
        rs -> {
          LocalDate b = rs.getObject("inicio", LocalDate.class);
          long cantidad = rs.getLong("cantidad");
          Barra barra = barras.get(b);
          if (barra == null) {
            return;
          }
          barra.porArea().merge(rs.getString("area"), cantidad, Long::sum);
          barra.porTipo().merge(rs.getString("tipo"), cantidad, Long::sum);
          barras.put(b, new Barra(b, barra.total() + cantidad, barra.porArea(), barra.porTipo()));
        });
    return new Volumen(agrupacion, List.copyOf(barras.values()));
  }

  /** Los resultados de una verificación, en el orden en que se muestran. */
  static final List<String> RESULTADOS =
      List.of("VALIDO", "ANULADO", "VENCIDO", "NO_VALIDO", "NO_DISPONIBLE");

  /**
   * Bloque 5 (DRA-88): las verificaciones del portal público. Con {@code LEFT JOIN}, las que no
   * tienen documento (No válido) solo cuentan sin filtro de área ni de tipo.
   */
  private Verificaciones verificaciones(
      Filtro filtro, LocalDate desde, LocalDate hasta, long dias, OffsetDateTime anteriorIni) {
    OffsetDateTime ini = inicioDe(desde);
    OffsetDateTime fin = inicioDe(hasta.plusDays(1));
    long anterior =
        jdbc.queryForObject(
            """
            SELECT count(*)
            FROM verificacion_publica v LEFT JOIN documento d ON d.id = v.documento_id
            WHERE v.realizada_en >= :ini AND v.realizada_en < :fin
              AND (CAST(:area AS smallint) IS NULL OR d.area_id = :area)
              AND (CAST(:tipo AS smallint) IS NULL OR d.tipo_documento_id = :tipo)
            """,
            filtro.entre(anteriorIni, ini),
            Long.class);
    Map<String, Long> porResultado = new LinkedHashMap<>();
    RESULTADOS.forEach(r -> porResultado.put(r, 0L));
    long[] medios = new long[2];
    jdbc.query(
        """
        SELECT v.medio, v.resultado, count(*) AS cantidad
        FROM verificacion_publica v LEFT JOIN documento d ON d.id = v.documento_id
        WHERE v.realizada_en >= :ini AND v.realizada_en < :fin
          AND (CAST(:area AS smallint) IS NULL OR d.area_id = :area)
          AND (CAST(:tipo AS smallint) IS NULL OR d.tipo_documento_id = :tipo)
        GROUP BY 1, 2
        """,
        filtro.entre(ini, fin),
        rs -> {
          long cantidad = rs.getLong("cantidad");
          porResultado.merge(rs.getString("resultado"), cantidad, Long::sum);
          medios["QR".equals(rs.getString("medio")) ? 0 : 1] += cantidad;
        });
    List<Conteo> porTipo =
        jdbc.query(
            """
            SELECT t.nombre, count(*) AS cantidad
            FROM verificacion_publica v
            JOIN documento d ON d.id = v.documento_id
            JOIN tipo_documento t ON t.id = d.tipo_documento_id
            WHERE v.realizada_en >= :ini AND v.realizada_en < :fin
              AND (CAST(:area AS smallint) IS NULL OR d.area_id = :area)
              AND (CAST(:tipo AS smallint) IS NULL OR d.tipo_documento_id = :tipo)
            GROUP BY t.nombre ORDER BY cantidad DESC, t.nombre
            """,
            filtro.entre(ini, fin),
            (rs, i) -> new Conteo(rs.getString("nombre"), rs.getLong("cantidad")));

    var agrupacion = agrupacion(dias);
    Map<LocalDate, Barra> barras = barrasVacias(agrupacion, desde, hasta);
    jdbc.query(
        """
        SELECT date_trunc(:unidad, v.realizada_en AT TIME ZONE 'America/Lima')::date AS inicio,
               count(*) AS cantidad
        FROM verificacion_publica v LEFT JOIN documento d ON d.id = v.documento_id
        WHERE v.realizada_en >= :ini AND v.realizada_en < :fin
          AND (CAST(:area AS smallint) IS NULL OR d.area_id = :area)
          AND (CAST(:tipo AS smallint) IS NULL OR d.tipo_documento_id = :tipo)
        GROUP BY 1
        """,
        filtro.entre(ini, fin).addValue("unidad", unidad(agrupacion)),
        rs -> {
          LocalDate b = rs.getObject("inicio", LocalDate.class);
          Barra barra = barras.get(b);
          if (barra != null) {
            barras.put(b, new Barra(b, rs.getLong("cantidad"), barra.porArea(), barra.porTipo()));
          }
        });
    return new Verificaciones(
        new Cifra(medios[0] + medios[1], anterior),
        medios[0],
        medios[1],
        porResultado,
        porTipo,
        new Volumen(agrupacion, List.copyOf(barras.values())));
  }

  @Transactional(readOnly = true)
  public Filtros filtros() {
    return new Filtros(
        jdbc.query(
            "SELECT id, nombre FROM area ORDER BY nombre",
            (rs, i) -> new Opcion(rs.getShort("id"), rs.getString("nombre"))),
        jdbc.query(
            "SELECT id, nombre FROM tipo_documento ORDER BY nombre",
            (rs, i) -> new Opcion(rs.getShort("id"), rs.getString("nombre"))));
  }
}
