package pe.drasatipo.plataforma.indicadores;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

/**
 * DRA-87: lo que muestra la pantalla de indicadores para un periodo, un área y un tipo de
 * documento. Solo cifras agregadas: ningún dato del beneficiario (ni DNI ni nombre).
 *
 * <p>Los tiempos van en segundos; la pantalla los muestra en días y horas.
 */
public record Indicadores(
    Periodo periodo,
    Resumen resumen,
    Tiempos tiempos,
    List<TiemposDeArea> tiemposPorArea,
    List<EnEspera> enEspera,
    List<Calidad> calidadPorArea,
    List<Calidad> calidadPorTipo,
    Volumen volumen,
    Verificaciones verificaciones) {

  /** El periodo pedido y el anterior de la misma duración, con el que se comparan las cifras. */
  public record Periodo(
      LocalDate desde, LocalDate hasta, LocalDate anteriorDesde, LocalDate anteriorHasta) {}

  /** Una cifra del periodo y la del periodo anterior. */
  public record Cifra(long actual, long anterior) {}

  /**
   * Bloque 1. Los pendientes de revisión y los observados por corregir son una foto del momento: no
   * dependen del periodo.
   */
  public record Resumen(
      Cifra emitidos,
      Cifra anulados,
      Cifra reemitidos,
      long pendientesDeRevision,
      long observadosPorCorregir) {}

  /** La mediana y el 90 % de un tramo, en segundos, y cuántos documentos lo forman. */
  public record Tramo(Double mediana, Double p90, long cantidad) {
    /** Sin documentos en el tramo: no hay mediana ni 90 %. */
    public static final Tramo VACIO = new Tramo(null, null, 0);
  }

  /**
   * Bloque 2. Los tres primeros tramos son de los documentos firmados en el periodo; el de
   * corrección, de las correcciones hechas en el periodo.
   */
  public record Tiempos(
      Tramo registroARevision, Tramo revisionAFirma, Tramo total, Tramo observadoACorregido) {
    public static final Tiempos VACIOS =
        new Tiempos(Tramo.VACIO, Tramo.VACIO, Tramo.VACIO, Tramo.VACIO);
  }

  public record TiemposDeArea(String area, Tiempos tiempos) {}

  /** Un documento pendiente de revisión: el código, no el beneficiario. */
  public record EnEspera(String codigo, String area, String tipo, OffsetDateTime esperaDesde) {}

  /** Bloque 3. De los documentos registrados en el periodo, cuántos terminaron en cada caso. */
  public record Calidad(
      String nombre,
      long registrados,
      long observados,
      long rechazados,
      long anulados,
      long reemitidos) {}

  public enum Agrupacion {
    SEMANA,
    MES
  }

  /** Bloque 4. Documentos emitidos por semana o por mes, en total, por área y por tipo. */
  public record Volumen(Agrupacion agrupacion, List<Barra> barras) {}

  public record Barra(
      LocalDate inicio, long total, Map<String, Long> porArea, Map<String, Long> porTipo) {}

  /** DRA-88: cuántas verificaciones de un tipo de documento hubo en el periodo. */
  public record Conteo(String nombre, long cantidad) {}

  /**
   * Bloque 5 (DRA-88). Las verificaciones del portal público en el periodo. Las "No válido" no
   * tienen documento: con un filtro de área o de tipo, no se cuentan.
   *
   * @param porResultado VALIDO, ANULADO, VENCIDO, NO_VALIDO y NO_DISPONIBLE, siempre en ese orden
   * @param porTipo los tipos de documento más verificados, de mayor a menor
   * @param volumen las verificaciones por semana o por mes (sin desglose por área ni tipo)
   */
  public record Verificaciones(
      Cifra total,
      long porQr,
      long porCodigo,
      Map<String, Long> porResultado,
      List<Conteo> porTipo,
      Volumen volumen) {}
}
