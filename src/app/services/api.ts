const BASE_URL = 'https://patrimonio-gateway.onrender.com';

export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
}

class ApiService {
  private async getAuthHeaders(): Promise<Record<string, string>> {
    // Importar dinámicamente para evitar dependencias circulares
    const { auth } = await import('./auth');
    const token = auth.getAccessToken();
    
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    
    return headers;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    try {
      const authHeaders = await this.getAuthHeaders();

      const response = await fetch(`${BASE_URL}${endpoint}`, {
        ...options,
        headers: {
          ...authHeaders,
          ...options.headers,
        },
      });

      if (!response.ok) {
        // Manejar error de token expirado
        if (response.status === 401) {
          try {
            const errorData = await response.json();

            if (errorData.codigo === 'TOKEN_EXPIRADO') {
              const { auth } = await import('./auth');
              const refreshed = await auth.refreshToken();

              if (refreshed) {
                // Reintentar la petición original con el nuevo token
                return this.request(endpoint, options);
              } else {
                // La sesión ya fue limpiada por auth.refreshToken()
                // Disparar un evento para que el contexto de auth reaccione
                window.dispatchEvent(new CustomEvent('auth:session-expired'));
                return {
                  success: false,
                  message: 'Sesión expirada. Por favor, inicie sesión nuevamente.',
                };
              }
            }
          } catch (jsonError) {
            // Si no se puede parsear el JSON, continuar con el error genérico
          }
        }

        return {
          success: false,
          message: `Error ${response.status}: ${response.statusText}`,
        };
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('API Error:', error);
      return {
        success: false,
        message: 'Error de conexión',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  // Catálogos
  async getCatalogos() {
    return this.request('/bienes/catalogo');
  }

  async getCatalogo(id: string) {
    return this.request(`/bienes/catalogo/${id}`);
  }

  async createCatalogo(data: any) {
    return this.request('/bienes/catalogo', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateCatalogo(id: string, data: any) {
    return this.request(`/bienes/catalogo/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteCatalogo(id: string) {
    return this.request(`/bienes/catalogo/${id}`, { method: 'DELETE' });
  }

  // Estadísticas Globales
  async getGlobalStats() {
    return this.request('/bienes/stats');
  }

  // Búsqueda Global
  async globalSearch(q: string) {
    return this.request(`/bienes/search?q=${encodeURIComponent(q)}`);
  }

  // Muebles
  async getMuebles(filters?: { unidad?: string; condicion?: string; resguardante?: string; page?: number; limit?: number }) {
    const params = new URLSearchParams();
    if (filters?.unidad) params.append('unidad', filters.unidad);
    if (filters?.condicion) params.append('condicion', filters.condicion);
    if (filters?.resguardante) params.append('resguardante', filters.resguardante);
    if (filters?.page) params.append('page', String(filters.page));
    if (filters?.limit) params.append('limit', String(filters.limit));
    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/bienes/muebles${query}`);
  }

  async getMueblesStats() {
    return this.request('/bienes/muebles/stats');
  }

  async getMueble(id: string) {
    return this.request(`/bienes/muebles/${id}`);
  }

  async createMueble(data: any) {
    return this.request('/bienes/muebles', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateMueble(id: string, data: any) {
    return this.request(`/bienes/muebles/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteMueble(id: string) {
    return this.request(`/bienes/muebles/${id}`, { method: 'DELETE' });
  }

  // Cómputo
  async getComputo(filters?: { marca?: string; unidad?: string; condicion?: string; page?: number; limit?: number }) {
    const params = new URLSearchParams();
    if (filters?.marca) params.append('marca', filters.marca);
    if (filters?.unidad) params.append('unidad', filters.unidad);
    if (filters?.condicion) params.append('condicion', filters.condicion);
    if (filters?.page) params.append('page', String(filters.page));
    if (filters?.limit) params.append('limit', String(filters.limit));
    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/bienes/computo${query}`);
  }

  async getComputoStats() {
    return this.request('/bienes/computo/stats');
  }

  async getComputoItem(id: string) {
    return this.request(`/bienes/computo/${id}`);
  }

  async createComputo(data: any) {
    return this.request('/bienes/computo', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateComputo(id: string, data: any) {
    return this.request(`/bienes/computo/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteComputo(id: string) {
    return this.request(`/bienes/computo/${id}`, { method: 'DELETE' });
  }

  // Inmuebles
  async getInmuebles(filters?: { uso?: string; forma?: string; page?: number; limit?: number }) {
    const params = new URLSearchParams();
    if (filters?.uso) params.append('uso', filters.uso);
    if (filters?.forma) params.append('forma', filters.forma);
    if (filters?.page) params.append('page', String(filters.page));
    if (filters?.limit) params.append('limit', String(filters.limit));
    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/bienes/inmuebles${query}`);
  }

  async getInmueblesStats() {
    return this.request('/bienes/inmuebles/stats');
  }

  async getInmueble(id: string) {
    return this.request(`/bienes/inmuebles/${id}`);
  }

  async createInmueble(data: any) {
    return this.request('/bienes/inmuebles', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateInmueble(id: string, data: any) {
    return this.request(`/bienes/inmuebles/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteInmueble(id: string) {
    return this.request(`/bienes/inmuebles/${id}`, { method: 'DELETE' });
  }

  // Vehículos Render Backend
  async getVehiculosRender(filters?: { marca?: string; estado?: string; page?: number; limit?: number }) {
    const params = new URLSearchParams();
    if (filters?.marca) params.append('marca', filters.marca);
    if (filters?.estado) params.append('estado', filters.estado);
    if (filters?.page) params.append('page', String(filters.page));
    if (filters?.limit) params.append('limit', String(filters.limit));
    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/bienes/vehiculos${query}`);
  }

  async getVehiculosRenderStats() {
    return this.request('/bienes/vehiculos/stats');
  }

  async getVehiculoRender(id: string) {
    return this.request(`/bienes/vehiculos/${id}`);
  }

  async createVehiculoRender(data: any) {
    return this.request('/bienes/vehiculos', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateVehiculoRender(id: string, data: any) {
    return this.request(`/bienes/vehiculos/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteVehiculoRender(id: string) {
    return this.request(`/bienes/vehiculos/${id}`, { method: 'DELETE' });
  }

  // Control
  async getControl(filters?: { unidad?: string; condicion?: string; page?: number; limit?: number }) {
    const params = new URLSearchParams();
    if (filters?.unidad) params.append('unidad', filters.unidad);
    if (filters?.condicion) params.append('condicion', filters.condicion);
    if (filters?.page) params.append('page', String(filters.page));
    if (filters?.limit) params.append('limit', String(filters.limit));
    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/bienes/control${query}`);
  }

  async getControlStats() {
    return this.request('/bienes/control/stats');
  }

  async getControlItem(id: string) {
    return this.request(`/bienes/control/${id}`);
  }

  async createControl(data: any) {
    return this.request('/bienes/control', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateControl(id: string, data: any) {
    return this.request(`/bienes/control/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteControl(id: string) {
    return this.request(`/bienes/control/${id}`, { method: 'DELETE' });
  }

  // Balístico
  async getBalistico(filters?: { resguardante?: string; page?: number; limit?: number }) {
    const params = new URLSearchParams();
    if (filters?.resguardante) params.append('resguardante', filters.resguardante);
    if (filters?.page) params.append('page', String(filters.page));
    if (filters?.limit) params.append('limit', String(filters.limit));
    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/bienes/balistico${query}`);
  }

  async getBalisticoStats() {
    return this.request('/bienes/balistico/stats');
  }

  async getBalisticoItem(id: string) {
    return this.request(`/bienes/balistico/${id}`);
  }

  async createBalistico(data: any) {
    return this.request('/bienes/balistico', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateBalistico(id: string, data: any) {
    return this.request(`/bienes/balistico/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteBalistico(id: string) {
    return this.request(`/bienes/balistico/${id}`, { method: 'DELETE' });
  }

  async getTiposBien() {
    return this.request('/api/catalogos/tipos');
  }

  async getEstados() {
    return this.request('/api/catalogos/estados');
  }

  // Áreas
  async getAreas() {
    return this.request('/api/areas');
  }

  async getArea(id: number) {
    return this.request(`/api/areas/${id}`);
  }

  async createArea(data: { nombre: string; descripcion: string }) {
    return this.request('/api/areas', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateArea(id: number, data: { nombre: string; descripcion: string }) {
    return this.request(`/api/areas/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteArea(id: number) {
    return this.request(`/api/areas/${id}`, { method: 'DELETE' });
  }

  // Personas
  async getPersonas(area?: string) {
    const query = area ? `?area=${encodeURIComponent(area)}` : '';
    return this.request(`/api/personas${query}`);
  }

  async searchPersonas(q: string) {
    return this.request(`/api/personas/search?q=${encodeURIComponent(q)}`);
  }

  async getPersona(id: number) {
    return this.request(`/api/personas/${id}`);
  }

  async createPersona(data: {
    nombre_completo: string;
    puesto: string;
    id_area: number;
  }) {
    return this.request('/api/personas', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updatePersona(
    id: number,
    data: { nombre_completo: string; puesto: string; id_area: number }
  ) {
    return this.request(`/api/personas/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deletePersona(id: number) {
    return this.request(`/api/personas/${id}`, { method: 'DELETE' });
  }

  // Bienes
  async getBienes(filters?: { area?: string; estado?: string; tipo?: string }) {
    const params = new URLSearchParams();
    if (filters?.area) params.append('area', filters.area);
    if (filters?.estado) params.append('estado', filters.estado);
    if (filters?.tipo) params.append('tipo', filters.tipo);
    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/api/bienes${query}`);
  }

  async searchBienes(q: string) {
    return this.request(`/api/bienes/search?q=${encodeURIComponent(q)}`);
  }

  async getBienesStats() {
    return this.request('/api/bienes/stats');
  }

  async getBien(id: number) {
    return this.request(`/api/bienes/${id}`);
  }

  async createBien(data: {
    numero_inventario: string;
    descripcion: string;
    id_area: number;
    id_tipo_bien: number;
    id_estado: number;
    observaciones?: string;
  }) {
    return this.request('/api/bienes', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateBien(
    id: number,
    data: {
      numero_inventario: string;
      descripcion: string;
      id_area: number;
      id_tipo_bien: number;
      id_estado: number;
      observaciones?: string;
    }
  ) {
    return this.request(`/api/bienes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteBien(id: number) {
    return this.request(`/api/bienes/${id}`, { method: 'DELETE' });
  }

  // Vehículos
  async getVehiculos(filters?: { area?: string; estado?: string }) {
    const params = new URLSearchParams();
    if (filters?.area) params.append('area', filters.area);
    if (filters?.estado) params.append('estado', filters.estado);
    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/api/vehiculos${query}`);
  }

  async searchVehiculos(q: string) {
    return this.request(`/api/vehiculos/search?q=${encodeURIComponent(q)}`);
  }

  async getVehiculo(id: number) {
    return this.request(`/api/vehiculos/${id}`);
  }

  async createVehiculo(data: {
    numero_inventario: string;
    descripcion: string;
    id_area: number;
    id_estado: number;
    observaciones?: string;
    placas: string;
    marca: string;
    modelo: string;
    anio: number;
    numero_serie: string;
    color: string;
  }) {
    return this.request('/api/vehiculos', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateVehiculo(
    id: number,
    data: {
      numero_inventario: string;
      descripcion: string;
      id_area: number;
      id_estado: number;
      observaciones?: string;
      placas: string;
      marca: string;
      modelo: string;
      anio: number;
      numero_serie: string;
      color: string;
    }
  ) {
    return this.request(`/api/vehiculos/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteVehiculo(id: number) {
    return this.request(`/api/vehiculos/${id}`, { method: 'DELETE' });
  }

  // Resguardos
  async getResguardos(filters?: {
    activos?: boolean;
    persona?: string;
    bien?: string;
  }) {
    const params = new URLSearchParams();
    if (filters?.activos !== undefined)
      params.append('activos', String(filters.activos));
    if (filters?.persona) params.append('persona', filters.persona);
    if (filters?.bien) params.append('bien', filters.bien);
    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/api/resguardos${query}`);
  }

  async getResguardosStats() {
    return this.request('/api/resguardos/stats');
  }

  async getResguardo(id: number) {
    return this.request(`/api/resguardos/${id}`);
  }

  async createResguardo(data: {
    id_bien: number;
    id_persona: number;
    observaciones?: string;
  }) {
    return this.request('/api/resguardos', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async transferirResguardo(data: {
    id_bien: number;
    id_persona_nueva: number;
    observaciones?: string;
  }) {
    return this.request('/api/resguardos/transferir', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async finalizarResguardo(id: number, observaciones?: string) {
    return this.request(`/api/resguardos/${id}/finalizar`, {
      method: 'PATCH',
      body: JSON.stringify({ observaciones }),
    });
  }

  async updateResguardo(id: number, data: { observaciones: string }) {
    return this.request(`/api/resguardos/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteResguardo(id: number) {
    return this.request(`/api/resguardos/${id}`, { method: 'DELETE' });
  }
}

export const api = new ApiService();