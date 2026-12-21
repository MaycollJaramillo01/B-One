# Tests y seguimiento de casos

## Administrar evaluaciones

1. Entra con una cuenta de administración y abre **Crear tests**. También puedes entrar por Administración, Crear y editar tests.
2. Para redactar el test a mano, elige **Crear test**. Para usar un instrumento existente, entra en **Editar** o usa el icono de copia. Para usar el asistente, describe el objetivo y elige entre 1 y 12 preguntas. MiniLM compara el objetivo con las 90 preguntas de autoevaluación y arma una selección editable. Para temas fuera del banco, redacta tus preguntas o usa **Redactar preguntas nuevas con OpenAI** cuando esté configurado. Esta opción envía el objetivo escrito al proveedor.
3. Indica nombre, categoría, minutos, precio en COP y descripción. El precio 0 habilita el test gratuito. Para cambiar de gratuito a pago o viceversa, crea una copia. El test inicial permanece disponible.
4. Escribe un enunciado de al menos cinco caracteres, una dimensión y una acción concreta para puntuaciones bajas. Se permiten de 1 a 40 preguntas, hasta 7 dimensiones distintas y entre 2 y 8 opciones por pregunta. Cada opción recibe de 0 a 100 puntos y cada pregunta un peso entre 1 y 10. Usa más puntos para una respuesta favorable. En una pregunta negativa puedes invertir los puntos. Las respuestas deben ser distintas. Evita repetir enunciados.
5. Usa **Vista previa** para probar la puntuación sin registrar un resultado. **Guardar borrador** exige todas las preguntas completas y conserva la versión publicada. **Publicar test** aplica los cambios al catálogo. Si dos administradores editan a la vez, el guardado detecta versiones incompatibles.
6. Archivar oculta la evaluación a nuevos clientes. Quienes ya la pagaron pueden realizarla. Los reportes previos conservan su puntuación y las preguntas registradas al responder. Se mantiene una entrega por cuenta en tests sin certificado. Para una segunda medición independiente, duplica el test y publica la copia.

## Certificados internos

En Inicio, el filtro **Generales** incluye el diagnóstico inicial y los tests de comunicación interna, clima de equipo, organización del tiempo y adaptación al cambio. **Con certificado** incluye fundamentos de gestión de proyectos, atención al cliente, mejora continua de procesos y liderazgo de equipos.

Cada una de las cuatro pruebas de conocimientos tiene diez preguntas con una sola respuesta correcta entre cuatro opciones. Con pesos iguales, ocho aciertos equivalen a 80 puntos y permiten aprobar. La puntuación queda registrada por intento. Si no alcanzas el mínimo, abre el resultado más reciente y elige **Volver a intentarlo**.

En el creador puedes marcar **Emitir certificado interno de B One al aprobar** y definir un umbral de 1 a 100. Cada pregunta de una prueba con certificado necesita una opción de 100 puntos y el resto de 0. Si modificas los pesos, se aplicará el promedio ponderado. Duplica una de las cuatro pruebas para partir de una plantilla ya configurada.

El certificado contiene el nombre de la cuenta al aprobar, el test, la nota, el mínimo, la fecha, un identificador aleatorio y un QR. Puedes descargarlo desde el resultado, Mis reportes o Certificados. El código permite comprobar el registro, la fecha, las iniciales y el título sin iniciar sesión. No es una acreditación profesional externa ni incluye supervisión de identidad. Ningún certificado se emite de antemano.

La verificación consulta la instalación que emitió el documento. En el equipo local, abre el enlace o pega el código en Certificados desde ese mismo equipo. En el VPS, utiliza el dominio HTTPS definitivo antes de distribuir los PDF y conserva la base de datos en los respaldos.

## Puntuación

El servidor busca los puntos correspondientes a la opción elegida. Calcula el promedio ponderado y lo redondea al entero más cercano tanto en el resultado global como dentro de cada dimensión. En el ejemplo de prueba, una respuesta de 10 puntos con peso 3 y otra de 100 con peso 1 dan (10 × 3 + 100 × 1) ÷ 4 = 32,5. Se muestra 33/100. El cliente y el administrador pueden desplegar el desglose. El modelo de IA no altera la puntuación.

## Cómo avanza un caso

- Tras el test se crea un seguimiento asociado al reporte. En reportes anteriores a esta actualización usa **Iniciar seguimiento con IA**. El seguimiento aparece en Resultados y en Planes de evolución. La tercera página del PDF refleja el último estado.
- MiniLM compara las dimensiones con los objetivos y procesos del perfil. Se prioriza la mayor brecha sobre 100, ajustada por hasta 20 puntos de similitud semántica. Con el tema, la práctica más débil y el contexto, el modelo selecciona la ruta y la pregunta de seguimiento. El primer paso utiliza la acción vinculada al área prioritaria o pide validar un resultado alto.
- En **Registrar avance**, indica el porcentaje alcanzado y describe los cambios sin datos personales. El modelo clasifica la nota como bloqueo, trabajo en curso o logro. La aplicación combina esa señal con los porcentajes y el plan, registra la decisión y propone la próxima revisión. Una revisión sugerida es una fecha en el portal, sin reserva de agenda ni aviso automático.
- Antes de recibir un avance, las bandas de 0 a 39, 40 a 79 y 80 a 100 puntos proponen revisión en 7, 14 y 30 días. Después se utiliza el porcentaje de avance declarado. Se solicita revisión humana si el cliente la pide, si el avance es como máximo 20 % o si el modelo identifica un bloqueo con avance inferior al 75 %. En estos casos se sugiere revisión en dos días.
- En **Administración → Casos pendientes**, abre la solicitud y escribe una respuesta. El cliente puede verla en el portal y continuar el seguimiento. Las notas anteriores permanecen en el historial. Un avance de al menos 80 %, tres acciones completadas y una nota clasificada como logro permiten marcar el objetivo como alcanzado. Se puede reabrir.
- Para gestionar la información, el administrador puede consultar los resultados y el historial de cada caso. El usuario ve solo sus datos. El resumen generativo es opcional y utiliza las puntuaciones, preguntas de referencia y criterios. Las notas de seguimiento y el perfil se procesan en el servidor de B One.

## Modelo incluido

Modelo de similitud semántica [paraphrase-multilingual-MiniLM-L12-v2](https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2) en [versión ONNX cuantizada de Xenova](https://huggingface.co/Xenova/paraphrase-multilingual-MiniLM-L12-v2/tree/2c4055b12046f11709e9df2c122e59ffbdc2f900). Licencia Apache 2.0 en models/LICENSE.txt. Se ejecuta en CPU con ONNX Runtime. El paquete incluye pesos y tokenizador. No se necesita descargar el modelo al iniciar. La primera inferencia puede tardar unos segundos.

El algoritmo proporciona orientación organizacional. Los criterios, umbrales, rutas y textos son configuraciones piloto. Valida su utilidad con casos representativos antes de adoptar las recomendaciones en producción.
