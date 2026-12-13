package pe.drasatipo.plataforma.indicadores;

import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** DRA-87 (E10): indicadores de gestión y tiempos, para el Director y el Administrador. */
@RestController
@RequestMapping("/api/indicadores")
@PreAuthorize("hasAuthority('INDICADORES_VER')")
public class IndicadoresController {

  private final IndicadoresDeGestion indicadores;

  public IndicadoresController(IndicadoresDeGestion indicadores) {
    this.indicadores = indicadores;
  }

  /** Sin fechas, los últimos 30 días. Sin área ni tipo, todos. */
  @GetMapping
  public Indicadores indicadores(
      @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
          LocalDate desde,
      @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
          LocalDate hasta,
      @RequestParam(required = false) Short area,
      @RequestParam(required = false) Short tipo) {
    return indicadores.calcular(desde, hasta, area, tipo);
  }

  public record Opcion(short id, String nombre) {}

  public record Filtros(List<Opcion> areas, List<Opcion> tipos) {}

  /** Las áreas y los tipos de documento para los filtros de la pantalla. */
  @GetMapping("/filtros")
  public Filtros filtros() {
    return indicadores.filtros();
  }
}
