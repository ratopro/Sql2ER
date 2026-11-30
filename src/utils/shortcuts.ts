export interface ShortcutItem {
  id: string;
  keys: string;
  label: string;
  description: string;
  category:
    | 'Proyecto y Archivo'
    | 'Base de Datos y Lienzo'
    | 'Edición y Selección'
    | 'Vistas y Navegación'
    | 'Zoom y Escala'
    | 'Simulación SQL'
    | 'Ayuda';
}

export const APP_SHORTCUTS: ShortcutItem[] = [
  // Proyecto y Archivo
  {
    id: 'new_project',
    keys: 'Alt+N',
    label: 'Crear proyecto',
    description: 'Crea un nuevo proyecto vacío o desde una plantilla',
    category: 'Proyecto y Archivo',
  },
  {
    id: 'save_project',
    keys: 'Ctrl+S',
    label: 'Guardar proyecto',
    description: 'Guarda los cambios actuales en almacenamiento local',
    category: 'Proyecto y Archivo',
  },
  {
    id: 'open_saved',
    keys: 'Alt+O',
    label: 'Abrir proyecto guardado',
    description: 'Restaura el último proyecto guardado en el navegador',
    category: 'Proyecto y Archivo',
  },
  {
    id: 'close_project',
    keys: 'Alt+W',
    label: 'Cerrar proyecto',
    description: 'Cierra el proyecto abierto actualmente',
    category: 'Proyecto y Archivo',
  },
  {
    id: 'print_view',
    keys: 'Ctrl+P',
    label: 'Imprimir ventana activa',
    description: 'Abre la vista de impresión ajustada al folio seleccionado',
    category: 'Proyecto y Archivo',
  },
  {
    id: 'import_sql',
    keys: 'Ctrl+Shift+I',
    label: 'Importar SQL',
    description: 'Genera tablas y relaciones a partir de código SQL DDL',
    category: 'Proyecto y Archivo',
  },
  {
    id: 'export_sql',
    keys: 'Ctrl+Shift+E',
    label: 'Exportar SQL / Esquema',
    description: 'Exporta el esquema en SQL, migraciones, Mermaid o JSON',
    category: 'Proyecto y Archivo',
  },
  {
    id: 'templates',
    keys: 'Alt+P',
    label: 'Galería de plantillas',
    description: 'Carga plantillas predefinidas de bases de datos',
    category: 'Proyecto y Archivo',
  },

  // Base de Datos y Lienzo
  {
    id: 'add_database',
    keys: 'Alt+B',
    label: 'Nueva base de datos',
    description: 'Crea un nuevo contenedor de base de datos en el proyecto',
    category: 'Base de Datos y Lienzo',
  },
  {
    id: 'add_table',
    keys: 'Alt+T',
    label: 'Crear tabla rápida',
    description: 'Inserta una nueva tabla en la base de datos activa',
    category: 'Base de Datos y Lienzo',
  },
  {
    id: 'tool_select',
    keys: 'V',
    label: 'Herramienta Seleccionar',
    description: 'Selecciona, mueve o edita elementos en el diagrama ERD',
    category: 'Base de Datos y Lienzo',
  },
  {
    id: 'tool_pan',
    keys: 'H / Espacio',
    label: 'Mover lienzo (Mano)',
    description: 'Desplaza el lienzo libremente (mantén Espacio para mover)',
    category: 'Base de Datos y Lienzo',
  },
  {
    id: 'tool_table',
    keys: 'T',
    label: 'Herramienta Nueva Tabla',
    description: 'Haz clic en el lienzo para colocar una nueva tabla',
    category: 'Base de Datos y Lienzo',
  },
  {
    id: 'tool_connector',
    keys: 'C',
    label: 'Herramienta Conector',
    description: 'Conecta columnas entre tablas para crear relaciones FK',
    category: 'Base de Datos y Lienzo',
  },
  {
    id: 'tool_sticky',
    keys: 'N',
    label: 'Herramienta Nota Adhesiva',
    description: 'Añade una nota explicativa al lienzo',
    category: 'Base de Datos y Lienzo',
  },
  {
    id: 'tool_frame',
    keys: 'F',
    label: 'Herramienta Marco',
    description: 'Dibuja un marco para agrupar visualmente módulos',
    category: 'Base de Datos y Lienzo',
  },

  // Edición y Selección
  {
    id: 'undo',
    keys: 'Ctrl+Z',
    label: 'Deshacer',
    description: 'Revierte la última acción realizada',
    category: 'Edición y Selección',
  },
  {
    id: 'redo',
    keys: 'Ctrl+Y',
    label: 'Rehacer',
    description: 'Reaplica la última acción deshecha (también Ctrl+Shift+Z)',
    category: 'Edición y Selección',
  },
  {
    id: 'rename_element',
    keys: 'F2',
    label: 'Renombrar elemento',
    description: 'Renombra la tabla, base de datos, marco, nota o relación seleccionada',
    category: 'Edición y Selección',
  },
  {
    id: 'delete_element',
    keys: 'Supr',
    label: 'Eliminar selección',
    description: 'Elimina el elemento o grupo seleccionado previa confirmación',
    category: 'Edición y Selección',
  },
  {
    id: 'select_all',
    keys: 'Ctrl+A',
    label: 'Seleccionar todo',
    description: 'Selecciona todas las tablas, notas y marcos del lienzo',
    category: 'Edición y Selección',
  },
  {
    id: 'group_items',
    keys: 'Ctrl+G',
    label: 'Agrupar selección',
    description: 'Agrupa los elementos seleccionados para moverlos juntos',
    category: 'Edición y Selección',
  },
  {
    id: 'ungroup_items',
    keys: 'Ctrl+Shift+G',
    label: 'Desagrupar selección',
    description: 'Separa el grupo de los elementos seleccionados',
    category: 'Edición y Selección',
  },

  // Vistas y Navegación
  {
    id: 'view_erd',
    keys: 'Alt+1',
    label: 'Diagrama ERD',
    description: 'Cambia al lienzo interactivo de tablas y relaciones',
    category: 'Vistas y Navegación',
  },
  {
    id: 'view_er_model',
    keys: 'Alt+2',
    label: 'Modelo Entidad-Relación',
    description: 'Cambia al modelo conceptual E-R (notación Chen)',
    category: 'Vistas y Navegación',
  },
  {
    id: 'view_simulator',
    keys: 'Alt+3',
    label: 'Simulación SQL',
    description: 'Abre la consola y explorador SQL en memoria',
    category: 'Vistas y Navegación',
  },
  {
    id: 'run_simulation',
    keys: 'F5',
    label: 'Re-ejecutar simulación SQL',
    description: 'Recrea la base de datos en memoria con los cambios del diagrama',
    category: 'Vistas y Navegación',
  },
  {
    id: 'toggle_timeline',
    keys: 'Alt+L',
    label: 'Línea de Tiempo',
    description: 'Muestra u oculta la barra de versiones y migraciones',
    category: 'Vistas y Navegación',
  },
  {
    id: 'open_views',
    keys: 'Alt+V',
    label: 'Gestor de Vistas SQL',
    description: 'Crea, consulta o edita vistas SQL del proyecto',
    category: 'Vistas y Navegación',
  },
  {
    id: 'toggle_menu',
    keys: 'Alt+M',
    label: 'Menú lateral',
    description: 'Abre o cierra el panel de navegación principal',
    category: 'Vistas y Navegación',
  },
  {
    id: 'toggle_theme',
    keys: 'Alt+D',
    label: 'Tema claro / oscuro',
    description: 'Alterna entre apariencia clara y oscura',
    category: 'Vistas y Navegación',
  },
  {
    id: 'toggle_minimap',
    keys: 'M',
    label: 'Mostrar / ocultar minimapa',
    description: 'Alterna el minimapa de navegación en el Diagrama ERD',
    category: 'Vistas y Navegación',
  },

  // Zoom y Escala
  {
    id: 'zoom_in',
    keys: '+',
    label: 'Acercar lienzo',
    description: 'Aumenta el zoom del diagrama activo',
    category: 'Zoom y Escala',
  },
  {
    id: 'zoom_out',
    keys: '-',
    label: 'Alejar lienzo',
    description: 'Reduce el zoom del diagrama activo',
    category: 'Zoom y Escala',
  },
  {
    id: 'zoom_reset',
    keys: '0',
    label: 'Zoom al 100%',
    description: 'Restablece el zoom del lienzo al 100%',
    category: 'Zoom y Escala',
  },
  {
    id: 'fit_screen',
    keys: 'Shift+1',
    label: 'Ajustar a la pantalla',
    description: 'Encuadra todo el diagrama dentro de la ventana visible',
    category: 'Zoom y Escala',
  },
  {
    id: 'font_inc',
    keys: 'Ctrl++',
    label: 'Aumentar texto',
    description: 'Incrementa el tamaño de fuente global de la aplicación',
    category: 'Zoom y Escala',
  },
  {
    id: 'font_dec',
    keys: 'Ctrl+-',
    label: 'Reducir texto',
    description: 'Reduce el tamaño de fuente global de la aplicación',
    category: 'Zoom y Escala',
  },
  {
    id: 'font_reset',
    keys: 'Ctrl+0',
    label: 'Texto al 100%',
    description: 'Restablece la escala global de texto al 100%',
    category: 'Zoom y Escala',
  },

  // Simulación SQL
  {
    id: 'sim_exec',
    keys: 'Ctrl+Enter',
    label: 'Ejecutar consulta SQL',
    description: 'Ejecuta el código escrito en la pestaña activa del editor SQL',
    category: 'Simulación SQL',
  },
  {
    id: 'sim_full_script',
    keys: 'Alt+S',
    label: 'Script SQL completo',
    description: 'Visualiza el script cronológico completo con las líneas de tiempo',
    category: 'Simulación SQL',
  },
  {
    id: 'sim_new_tab',
    keys: 'Alt+K',
    label: 'Nueva pestaña SQL',
    description: 'Abre una nueva pestaña de consulta en el simulador',
    category: 'Simulación SQL',
  },
  {
    id: 'sim_reset',
    keys: 'Alt+R',
    label: 'Reiniciar datos simulados',
    description: 'Restaura los registros de prueba iniciales de todas las tablas',
    category: 'Simulación SQL',
  },

  // Ayuda
  {
    id: 'help_shortcuts',
    keys: 'F1 / ?',
    label: 'Ayuda de atajos de teclado',
    description: 'Abre o cierra esta ventana de referencia rápida (también Ctrl+/)',
    category: 'Ayuda',
  },
  {
    id: 'escape',
    keys: 'Esc',
    label: 'Cerrar / Cancelar',
    description: 'Cierra ventanas modales, menús o vuelve al diagrama principal',
    category: 'Ayuda',
  },
];

export const SHORTCUT_CATEGORIES: ShortcutItem['category'][] = [
  'Proyecto y Archivo',
  'Base de Datos y Lienzo',
  'Edición y Selección',
  'Vistas y Navegación',
  'Zoom y Escala',
  'Simulación SQL',
  'Ayuda',
];
