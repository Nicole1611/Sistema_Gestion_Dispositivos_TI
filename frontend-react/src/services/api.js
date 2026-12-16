
const API_URL = 'http://localhost:3000/api'

// Iniciar sesión
export async function iniciarSesion(correo, contrasena) {
  const respuesta = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ correo, contrasena }),
  })

  const resultado = await respuesta.json()

  if (!respuesta.ok) {
    throw new Error(resultado.mensaje || 'Error al iniciar sesión')
  }

  return resultado
}

// Consultar períodos académicos
export async function obtenerPaos() {
  const token = sessionStorage.getItem('token')

  const respuesta = await fetch(`${API_URL}/paos`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  const resultado = await respuesta.json()

  if (!respuesta.ok) {
    throw new Error(resultado.mensaje || 'Error al consultar los PAO')
  }

  return resultado
}

// Registrar período académico
export async function registrarPao(datos) {
  const token = sessionStorage.getItem('token')

  const respuesta = await fetch(`${API_URL}/paos`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(datos),
  })

  const resultado = await respuesta.json()

  if (!respuesta.ok) {
    throw new Error(resultado.mensaje || 'Error al registrar el PAO')
  }

  return resultado
}

// Actualizar período académico
export async function actualizarPao(id, datos) {
  const token = sessionStorage.getItem('token')

  const respuesta = await fetch(`${API_URL}/paos/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(datos),
  })

  const resultado = await respuesta.json()

  if (!respuesta.ok) {
    throw new Error(resultado.mensaje || 'Error al actualizar el PAO')
  }

  return resultado
}

// Finalizar período académico
export async function finalizarPao(id) {
  const token = sessionStorage.getItem('token')

  const respuesta = await fetch(`${API_URL}/paos/${id}/finalizar`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  const resultado = await respuesta.json()

  if (!respuesta.ok) {
    throw new Error(resultado.mensaje || 'Error al finalizar el PAO')
  }

  return resultado
}

// Consultar datos para asignar laptops
export async function obtenerDatosAsignacion() {
  const token = sessionStorage.getItem('token')

  const respuesta = await fetch(`${API_URL}/asignaciones/datos`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  const resultado = await respuesta.json()

  if (!respuesta.ok) {
    throw new Error(resultado.mensaje || 'Error al consultar los datos de asignación')
  }

  return resultado
}

// Registrar asignación de laptop a docente tutor
export async function registrarAsignacion(datos) {
  const token = sessionStorage.getItem('token')

  const respuesta = await fetch(`${API_URL}/asignaciones`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(datos),
  })

  const resultado = await respuesta.json()

  if (!respuesta.ok) {
    throw new Error(resultado.mensaje || 'Error al registrar la asignación')
  }

  return resultado
}
// Consultar asignaciones registradas
export async function obtenerAsignaciones() {
  const token = sessionStorage.getItem('token')

  const respuesta = await fetch(`${API_URL}/asignaciones`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  const resultado = await respuesta.json()

  if (!respuesta.ok) {
    throw new Error(resultado.mensaje || 'Error al consultar las asignaciones')
  }

  return resultado
}


 // Transferir laptop entre docentes tutores
export async function transferirLaptop(datos) {
  const token = sessionStorage.getItem('token')

  const respuesta = await fetch(`${API_URL}/asignaciones/transferir`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(datos),
  })

  const resultado = await respuesta.json()

  if (!respuesta.ok) {
    throw new Error(resultado.mensaje || 'Error al transferir la laptop')
  }

  return resultado
}

// Consultar únicamente las laptops asignadas al docente que inició sesión
export async function obtenerMisAsignaciones() {
  const token = sessionStorage.getItem('token')

  try {
    const respuesta = await fetch(
      `${API_URL}/asignaciones/mis-asignaciones`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    )

    const resultado = await respuesta.json()

    if (!respuesta.ok) {
      throw new Error(
        resultado.mensaje || 'Error al consultar mis laptops asignadas'
      )
    }

    return resultado.datos || []

  } catch (error) {
    console.error('Error en obtenerMisAsignaciones:', error)
    throw error
  }
}

// Consultar estudiantes que tienen o tuvieron préstamos con el docente
export async function obtenerMisEstudiantes() {
  const token = sessionStorage.getItem('token')

  const respuesta = await fetch(
    `${API_URL}/prestamos/mis-estudiantes`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  )

  const resultado = await respuesta.json()

  if (!respuesta.ok) {
    throw new Error(
      resultado.mensaje || 'Error al consultar mis estudiantes'
    )
  }

  return resultado.datos || []
}

// Registrar devolución de una laptop
export async function registrarDevolucion(id_prestamo, estado_recepcion) {
    const token = sessionStorage.getItem('token')

    const respuesta = await fetch(
        `${API_URL}/prestamos/${id_prestamo}/devolucion`,
        {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({
                estado_recepcion
            })
        }
    )

    const resultado = await respuesta.json()

    if (!respuesta.ok) {
        throw new Error(
            resultado.mensaje || 'Error al registrar la devolución'
        )
    }

    return resultado
}

export async function registrarDevolucionesMultiples(devoluciones) {
    const token = sessionStorage.getItem('token')

    const respuesta = await fetch(
        `${API_URL}/prestamos/devoluciones-multiples`,
        {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({
                devoluciones
            })
        }
    )

    const resultado = await respuesta.json()

    if (!respuesta.ok) {
        throw new Error(
            resultado.mensaje || 'Error al registrar las devoluciones'
        )
    }

    return resultado
}


// Registrar múltiples préstamos
export async function registrarPrestamosMultiples(prestamos) {
    const token = sessionStorage.getItem('token');

    const respuesta = await fetch(`${API_URL}/prestamos/multiples`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ prestamos })
    });

    const resultado = await respuesta.json();

    if (!respuesta.ok) {
        throw new Error(
            resultado.mensaje || 'Error al registrar los préstamos.'
        );
    }

    return resultado;
}
// Consultar todos los préstamos del sistema (Administrador)
export async function obtenerTodosLosPrestamos() {
  const token = sessionStorage.getItem('token')

  const respuesta = await fetch(`${API_URL}/prestamos/todos`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  const resultado = await respuesta.json()

  if (!respuesta.ok) {
    throw new Error(
      resultado.mensaje || 'Error al consultar todos los préstamos'
    )
  }

  return resultado.datos || []
}

export async function anularPrestamo(id_prestamo, motivo_anulacion) {
  const token = sessionStorage.getItem('token')

  const respuesta = await fetch(
    `${API_URL}/prestamos/${id_prestamo}/anular`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        motivo_anulacion,
      }),
    }
  )

  const resultado = await respuesta.json()

  if (!respuesta.ok) {
    throw new Error(
      resultado.mensaje || 'Error al anular el préstamo'
    )
  }

  return resultado
}

// ===============================
// MANTENIMIENTOS
// ===============================

export async function obtenerLaptopsParaMantenimiento() {
    const token = sessionStorage.getItem('token');

    const respuesta = await fetch(`${API_URL}/mantenimientos/laptops-disponibles`, {
        headers: {
            Authorization: `Bearer ${token}`
        }
    });

    const resultado = await respuesta.json();

    if (!respuesta.ok) {
        throw new Error(resultado.mensaje || 'Error al consultar las laptops.');
    }

    return resultado.datos;
}

export async function obtenerTodosLosMantenimientos() {
    const token = sessionStorage.getItem('token');

    const respuesta = await fetch(`${API_URL}/mantenimientos`, {
        headers: {
            Authorization: `Bearer ${token}`
        }
    });

    const resultado = await respuesta.json();

    if (!respuesta.ok) {
        throw new Error(resultado.mensaje || 'Error al consultar los mantenimientos.');
    }

    return resultado.datos;
}

export async function registrarMantenimiento(datos) {
    const token = sessionStorage.getItem('token');

    const respuesta = await fetch(`${API_URL}/mantenimientos`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(datos)
    });

    const resultado = await respuesta.json();

    if (!respuesta.ok) {
        throw new Error(resultado.mensaje || 'No se pudo registrar el mantenimiento.');
    }

    return resultado;
}

export async function finalizarMantenimiento(id, datos) {
    const token = sessionStorage.getItem('token');

    const respuesta = await fetch(`${API_URL}/mantenimientos/${id}/finalizar`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(datos)
    });

    const resultado = await respuesta.json();

    if (!respuesta.ok) {
        throw new Error(resultado.mensaje || 'No se pudo finalizar el mantenimiento.');
    }

    return resultado;
}
