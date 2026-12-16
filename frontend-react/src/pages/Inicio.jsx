
import { useEffect, useState } from 'react'
import Layout from '../layouts/Layout'
import {
  obtenerMisAsignaciones,
  obtenerMisEstudiantes
} from '../services/api'
import './Inicio.css'

function Inicio() {

  // Estadísticas del administrador
  const [estadisticas, setEstadisticas] = useState({
    totalUsuarios: '—',
    totalDispositivos: '—',
    totalAsignaciones: '—',
    paoActivo: '—'
  })

  // Estadísticas del docente
  const [estadisticasDocente, setEstadisticasDocente] = useState({
    totalLaptops: '—',
    prestamosActivos: '—',
    prestamosHoy: '—'
  })

  // Estadísticas del técnico
  const [estadisticasTecnico, setEstadisticasTecnico] = useState({
    totalLaptops: '—',
    disponibles: '—',
    enMantenimiento: '—',
    danadas: '—'
  })

  // Usuario autenticado
  const usuario = JSON.parse(
    sessionStorage.getItem('usuario') || '{}'
  )

  const roles = usuario.roles || []
  const rol = roles[0] || ''

  const nombreCompleto =
    `${usuario.nombres || ''} ${usuario.apellidos || ''}`.trim()

  // Paneles según el rol
  const paneles = {

    Administrador: {
      titulo: 'Bienvenido al panel de administración',
      descripcion:
        'Administra y supervisa los recursos tecnológicos de la carrera.',
      informacion:
        'Desde este panel puedes gestionar usuarios, docentes, estudiantes, laptops, períodos académicos y asignaciones.',
      tarjetas: [
        {
          titulo: 'Usuarios',
          valor: estadisticas.totalUsuarios,
          descripcion: 'Usuarios registrados'
        },
        {
          titulo: 'Laptops',
          valor: estadisticas.totalDispositivos,
          descripcion: 'Total registradas'
        },
        {
          titulo: 'Asignaciones',
          valor: estadisticas.totalAsignaciones,
          descripcion: 'Laptops asignadas a docentes'
        },
        {
          titulo: 'Período académico',
          valor: estadisticas.paoActivo,
          descripcion: 'PAO activo'
        }
      ]
    },

    Tecnico: {
      titulo: 'Bienvenido al panel técnico',
      descripcion:
        'Gestiona y supervisa el inventario tecnológico.',
      informacion:
        'Desde este panel podrás consultar las laptops, revisar sus estados, registrar mantenimientos, dar de baja equipos y controlar su disponibilidad.',
      tarjetas: [
        {
          titulo: 'Laptops',
          valor: estadisticasTecnico.totalLaptops,
          descripcion: 'Total registradas'
        },
        {
          titulo: 'Disponibles',
          valor: estadisticasTecnico.disponibles,
          descripcion: 'Listas para asignación o préstamo'
        },
        {
          titulo: 'En mantenimiento',
          valor: estadisticasTecnico.enMantenimiento,
          descripcion: 'Laptops en revisión'
        },
        {
          titulo: 'Dañadas',
          valor: estadisticasTecnico.danadas,
          descripcion: 'Laptops reportadas'
        }
      ]
    },

    Docente: {
      titulo: 'Bienvenido al panel docente',
      descripcion:
        'Consulta las laptops que tienes asignadas y gestiona los préstamos.',
      informacion:
        'Desde este panel podrás consultar tus laptops asignadas, registrar préstamos a estudiantes y gestionar devoluciones.',
      tarjetas: [
        {
          titulo: 'Mis laptops',
          valor: estadisticasDocente.totalLaptops,
          descripcion: 'Laptops asignadas a tu cargo'
        },
        {
          titulo: 'Préstamos activos',
          valor: estadisticasDocente.prestamosActivos,
          descripcion: 'Equipos entregados a estudiantes'
        },
        {
          titulo: 'Préstamos de hoy',
          valor: estadisticasDocente.prestamosHoy,
          descripcion: 'Préstamos registrados hoy'
        }
      ]
    }
  }

  const panel = paneles[rol]

  // Consultar estadísticas
  useEffect(() => {

    async function cargarEstadisticas() {

      const token = sessionStorage.getItem('token')

      try {

        // Administrador
        if (rol === 'Administrador') {

          const respuesta = await fetch(
            'http://localhost:3000/api/dashboard/estadisticas',
            {
              headers: {
                Authorization: `Bearer ${token}`
              }
            }
          )

          const resultado = await respuesta.json()

          if (!respuesta.ok) {
            throw new Error(resultado.mensaje)
          }

          setEstadisticas({
            totalUsuarios: resultado.datos.totalUsuarios,
            totalDispositivos: resultado.datos.totalDispositivos,
            totalAsignaciones: resultado.datos.totalAsignaciones,
            paoActivo: resultado.datos.paoActivo || 'Sin PAO activo'
          })
        }

        // Técnico
        if (rol === 'Tecnico' || rol === 'Técnico') {

          const respuesta = await fetch(
            'http://localhost:3000/api/dashboard/estadisticas-tecnico',
            {
              headers: {
                Authorization: `Bearer ${token}`
              }
            }
          )

          const resultado = await respuesta.json()

          if (!respuesta.ok) {
            throw new Error(resultado.mensaje)
          }

          setEstadisticasTecnico({
            totalLaptops: resultado.datos.totalLaptops ?? 0,
            disponibles: resultado.datos.disponibles ?? 0,
            enMantenimiento: resultado.datos.enMantenimiento ?? 0,
            danadas: resultado.datos.danadas ?? 0
          })
        }

        // Docente
        if (rol === 'Docente') {

          const [asignaciones, prestamos] = await Promise.all([
            obtenerMisAsignaciones(),
            obtenerMisEstudiantes()
          ])

          const prestamosActivos = prestamos.filter(
            prestamo => prestamo.estado_prestamo === 'Activo'
          ).length

          const hoy = new Date().toLocaleDateString('es-EC')

          const prestamosHoy = prestamos.filter(prestamo => {
            if (!prestamo.fecha_entrega) return false

            const fechaPrestamo = new Date(
              prestamo.fecha_entrega
            ).toLocaleDateString('es-EC')

            return fechaPrestamo === hoy
          }).length

          setEstadisticasDocente({
            totalLaptops: asignaciones.length,
            prestamosActivos,
            prestamosHoy
          })
        }

      } catch (error) {
        console.error(
          'Error al cargar estadísticas del panel:',
          error
        )
      }
    }

    cargarEstadisticas()

  }, [rol])

  return (
    <Layout>
      <section className="dashboard">

        <header className="welcome-section">
          <h1>Hola, {nombreCompleto}</h1>

          <p>
            Rol:{' '}
            <strong>
              {rol === 'Tecnico' || rol === 'Técnico'
                ? 'Técnico'
                : rol}
            </strong>
          </p>
        </header>

        {!panel ? (
          <p>No se encontró un panel para el rol asignado.</p>
        ) : (
          <>
            <section className="dashboard-bienvenida">
              <h2>{panel.titulo}</h2>
              <p>{panel.descripcion}</p>
            </section>

            <section className="dashboard-cards">

              {panel.tarjetas.map((tarjeta, index) => (
                <article
                  className="dashboard-card"
                  key={index}
                >
                  <h3>{tarjeta.titulo}</h3>

                  <p className="card-number">
                    {tarjeta.valor}
                  </p>

                  <span>{tarjeta.descripcion}</span>
                </article>
              ))}

            </section>

            <section className="dashboard-information">
              <h2>Información del sistema</h2>
              <p>{panel.informacion}</p>
            </section>
          </>
        )}

      </section>
    </Layout>
  )
}

export default Inicio
