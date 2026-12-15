import BarraNavegacion from '../components/BarraNavegacion';

export default function ProfesorPage() {
  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#F4F6F9' }}>
      <BarraNavegacion />
      <main style={{ maxWidth: '1100px', margin: '0 auto', padding: '28px 20px' }}>
        <h1 style={{ color: '#0A1630', marginBottom: '8px' }}>
          Consola Script Doctor / Mentoría Orientativa
        </h1>
        <p style={{ color: '#4A5568', marginBottom: '24px' }}>
          Espacio para revisar entregas de estudiantes, consultar el diagnóstico previo de los agentes de IA, leer su bitácora y diligenciar la Ficha de Mentoría.
        </p>

        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '10px',
            padding: '24px',
            borderLeft: '4px solid #F26522',
            boxShadow: '0 2px 8px rgba(10, 22, 48, 0.06)',
          }}
        >
          <h2 style={{ color: '#0A1630', fontSize: '1.1rem', marginTop: 0 }}>
            Próximo módulo a conectar en esta vista:
          </h2>
          <ul style={{ color: '#334155', lineHeight: '1.7', marginBottom: 0 }}>
            <li>Listado de estudiantes asignados y estado de avance en los 30 documentos constitutivos.</li>
            <li>Visor paralelo: enlace al Google Doc del estudiante + hallazgos estructurales del Agente IA + decisiones de bitácora.</li>
            <li>Formulario de Ficha de Mentoría (subtexto, dimensión emocional, voz autoral y acuerdos de reescritura).</li>
          </ul>
        </div>
      </main>
    </div>
  );
}
