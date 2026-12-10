# Qué piden clínicas y consultorios a su sistema

Investigación del 2026-12-10 para decidir qué sumar a la plataforma. La pregunta fue: ¿qué funciones piden médicos, recepcionistas y clínicas a su software de turnos e historia clínica?

## Cómo se buscó y qué no se pudo ver

- Se buscó en Reddit (r/medicine, r/FamilyMedicine, r/physicianassistant, r/medicalassistant, r/HealthIT, r/privatepractice), en foros y en prensa médica y de salud digital, en inglés y en español.
- **El buscador no devolvió hilos de Reddit.** Las conclusiones salen de encuestas a médicos (AMA, Stanford, Black Book, athenahealth), reseñas de usuarios en Capterra y G2, un estudio publicado en PubMed y guías de software para consultorios en Argentina. Las guías de proveedores venden su producto: se tomaron para ver qué funciones existen, no sus cifras.

## Lo que más se repite

| Pedido | Quién lo dice | Qué hace la plataforma |
|---|---|---|
| Recordatorio del turno con confirmación o cancelación en un toque, para bajar el ausentismo | Guías de turnos para clínicas argentinas; reseñas de Capterra y G2 (ReminderCall, DoctorConnect, AppointmentReminders.com); estudio de PubMed sobre recordatorios | **Sumado.** Email `reminderHours` antes (24 por defecto) con botón para confirmar o cancelar. |
| Saber quién faltó y registrarlo | Las mismas guías: el ausentismo sin aviso es el problema operativo número uno de los consultorios privados | **Sumado.** Estado `NoShow` ("Ausente"), cuenta en el resumen y en el informe por estado. |
| Recepción: marcar que el paciente llegó (check-in) | Guías y reseñas de software de recepción; quejas por procesos en papel | **Sumado.** Acción "Marcar llegada" para admin y especialista; el especialista ve "Llegó a las 10:12". |
| Lista de espera que ofrece el turno liberado | Guías argentinas y estadounidenses; un estudio en PMC sobre lista de espera automática en el portal del paciente (sin verificar en detalle) | Pendiente. Es el paso siguiente. |
| Turnos por WhatsApp | Guías y notas de prensa en Argentina (Ámbito, Mercado) | Pendiente. Necesita una cuenta de WhatsApp Business API de la clínica; el recordatorio por email deja el canal armado. |
| Cobro de seña (Mercado Pago) | Guías argentinas | Fuera de alcance por ahora: necesita un acuerdo comercial con el procesador de pagos. |
| Menos clics, menos alertas, que el sistema se adapte al flujo del consultorio | Encuestas de AMA, Stanford y Becker's sobre historia clínica electrónica | Regla de diseño ya vigente: los campos clínicos los define cada clínica en Configuración. |
| Formularios previos a la consulta sin app ni contraseña | Reseñas de IntakeQ y guías de intake | Pendiente. |

## Qué se dejó afuera y por qué

- **Cifras de reducción de ausentismo** (por ejemplo "60 % menos"): son de marketing y no se encontró la fuente primaria. El único dato medido que se encontró es un estudio de 2010 en una clínica académica (PubMed 20569761): 23,1 % de ausencias sin recordatorio, 17,3 % con recordatorio automático y 13,6 % con llamada del personal. Muestra que el recordatorio ayuda y que la confirmación humana ayuda más.
- **IA para documentar la consulta**: aparece primera en la encuesta de Black Book para 2026, pero es un producto aparte y con requisitos legales propios.

## Fuentes

- AMA, "8 things physicians are saying about their EHRs": <https://www.ama-assn.org/practice-management/digital/8-things-physicians-are-saying-about-their-ehrs>
- Stanford Medicine, encuesta sobre historia clínica electrónica: <https://med.stanford.edu/ehr/electronic-health-records-poll-results>
- Becker's, "What frustrates clinicians most about EHRs": <https://www.beckershospitalreview.com/healthcare-information-technology/ehrs/what-frustrates-clinicians-most-about-ehrs/>
- TechTarget, "EHR wish list: 5 things providers want from their EHRs in 2026": <https://techtarget.com/searchhealthit/feature/EHR-wish-list-5-things-providers-want-from-their-EHRs-in-2026-and-beyond>
- PubMed, "The effectiveness of outpatient appointment reminder systems in reducing no-show rates": <https://pubmed.ncbi.nlm.nih.gov/20569761/>
- Capterra, reseñas de DoctorConnect: <https://www.capterra.com/p/131888/DoctorConnect/reviews/?page=3>
- G2, reseñas de AppointmentReminders.com: <https://g2.com/products/appointmentreminders-com/reviews>
- Develop Argentina, gestión de turnos para reducir ausencias: <https://developargentina.com/guias/gestion-turnos-clinicas-reducir-ausencias-argentina>
- Develop Argentina, software para clínicas y consultorios 2026: <https://developargentina.com/blog/software-clinicas-consultorios-argentina-2026>
- Ámbito, IA argentina que organiza turnos médicos por WhatsApp: <https://www.ambito.com/tecnologia/desarrollo-nacional-crearon-una-ia-argentina-que-organiza-turnos-medicos-whatsapp-y-ya-se-prueba-consultorios-n6304027>
- PMC, lista de espera automática en el portal del paciente: <https://pmc.ncbi.nlm.nih.gov/articles/PMC11938453/>
