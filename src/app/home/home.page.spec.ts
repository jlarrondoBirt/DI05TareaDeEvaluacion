import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { HomePage } from './home.page';
import { EdadService } from '../services/edad.service';
import { EntradaService, ResultadoEntrada } from '../services/entrada.service';

// Agrupa todas las pruebas relacionadas con la página principal.
describe('HomePage', () => {
  // "component" es la instancia de la página que se está probando.
  let component: HomePage;
  // "fixture" conecta la instancia del componente con su plantilla HTML.
  let fixture: ComponentFixture<HomePage>;
  // Mock de la función del servicio que valida el código de entrada.
  // Se controla en cada prueba para simular respuestas correctas o errores.  
  // ---> ReturnType<typeof vi.fn> obtiene automáticamente el tipo de dato que devuelve vi.fn() y lo utiliza como tipo para la variable validarEntrada.
  // De esta forma, TypeScript sabe que la variable contiene una función simulada de Vitest y permite usar métodos como mockResolvedValue, mockRejectedValue o mockReturnValue.
  let validarEntrada: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    // Se crea una función simulada nueva antes de cada prueba para evitar que las llamadas o resultados de una prueba afecten a otra.
    validarEntrada = vi.fn();

    // Configura el entorno de pruebas de Angular. Se importa HomePage y se sustituye EntradaService por un objeto simulado.
    TestBed.configureTestingModule({
      imports: [HomePage],
      providers: [
        { provide: EntradaService, useValue: { validarEntrada } },
      ],
    });

    // Crea la página y obtiene tanto su instancia como su representación DOM.
    fixture = TestBed.createComponent(HomePage);
    component = fixture.componentInstance;

    // Ejecuta el ciclo inicial de Angular para renderizar la plantilla.
    fixture.detectChanges();
  });

  afterEach(() => {
    // Devuelve los temporizadores reales después de cada prueba. Esto evita
    // que los fake timers utilizados en una prueba afecten a las siguientes.
    vi.useRealTimers();
  });

  // Comprueba que el componente se crea y que su contenido principal aparece.
  it('crea la página y muestra el formulario principal', () => {
    expect(component).toBeTruthy();
    // TODO - Obsrevamos el elemento con selector "ion-card-title", solo tenemos uno en este caso
    const titulo = fixture.nativeElement.querySelector('ion-card-title');
    expect(titulo).not.toBeNull();
    expect(titulo.textContent).toContain('Valida tu entrada');
  });

  // Estas pruebas comprueban reglas que no necesitan consultar servicios.
  describe('reglas síncronas', () => {
    // TODO - Una persona menor de 18 años no puede acceder.
    it('rechaza 17 años', () => {
      expect(component.esMayorDeEdad(17)).toBe(false);
    });

    // TODO - La edad mínima permitida es exactamente 18 años.
    it('acepta exactamente 18 años', () => {
      expect(component.esMayorDeEdad(18)).toBe(true);
    });

    // TODO - También se aceptan personas que superan la edad mínima.
    it('acepta una edad superior a 18 años', () => {
      expect(component.esMayorDeEdad(30)).toBe(true);
    });

    // Comprueba que calcula la edad a partir del año de nacimiento
    it('calcula la edad a partir del año de nacimiento', () => {
      // Obtenemos el año actual.
      const anyoActual = new Date().getFullYear();

      // Indicamos un año de nacimiento.
      const anyoNacimiento = 2000;

      // Calculamos la edad utilizando el método de HomePage.
      const edad = component.calcularEdad(anyoNacimiento);

      // Comprobamos que el resultado es correcto.
      expect(edad).toBe(anyoActual - anyoNacimiento);
    });

    // TODO - Si faltan campos obligatorios, se muestra un error y no se consulta el servicio porque la solicitud se detiene antes.
    it('no solicita acceso cuando faltan datos obligatorios', async () => {
      // Llamar a solicitarAcceso
      component.nombre = '';
      component.anyoNacimiento = new Date().getFullYear() - 25;
      component.codigoEntrada='';

      await component.solicitarAcceso();
      /* Controlar los valores de estado y mensjae
       * Comprobar que validarEntrada se puede llamar
       */
      expect(component.estado).toBe('error');
      expect(component.mensaje).toBe('Completa un nombre, un año válido y el código de entrada.');
      expect(validarEntrada).not.toHaveBeenCalled();
    });

    // TODO - Una persona menor de edad se rechaza antes de validar su código.
    it('rechaza una persona menor antes de consultar la entrada', async () => {
      // Añadir valores necesarios del componente
      component.nombre = 'Alex García';
      component.anyoNacimiento = new Date().getFullYear() - 17;
      component.codigoEntrada = 'FEST-2026'
      // Llamar a solicitarAcceso
      await component.solicitarAcceso();
      /* Controlar los valores de estado y mensjae
       * Comprobar que validarEntrada se puede llamar
       */
      expect(component.estado).toBe('error');
      expect(component.mensaje).toBe('El acceso está reservado a personas mayores de edad.');
      expect(validarEntrada).not.toHaveBeenCalled();
    });
  });

  // TODO - Comprueba la comunicación entre HomePage y EntradaService.
  describe('colaboración con EntradaService', () => {
    // Prepara datos válidos reutilizables en las pruebas del servicio.
    const prepararFormulario = (): void => {
      component.nombre = 'Alex García';
      component.anyoNacimiento = new Date().getFullYear() - 25;
      component.codigoEntrada = 'FEST-2026';
    };

    // TODO - Simula una promesa correcta y verifica el estado de carga y el resultado.
    it('indica carga y procesa una promesa resuelta', async () => {
      // Definir los valores de ResultadoEntrada para una entrada autorizada
      const resultado : ResultadoEntrada = {
        autorizada: true,
        mensaje: 'Acceso concedido',
      }
      // Resolver el mock con ResultadoEntrada
      validarEntrada.mockResolvedValue(resultado);
      // Definir los valores del component
      prepararFormulario();
      /* Llamar a solicitarAcceso
       * Comprobar el estado cargando
       * Esperar a que termine la solicitud
       */
      const solicitud = component.solicitarAcceso();

      expect(component.estado).toBe('cargando');
      expect(component.mensaje).toBe('Consultando la entrada...');

      await solicitud;
      /* Comprobar que validarEntrada se llame una vez
       * Comprobar pasándole el valor FEST-2026 a validarEntrada
       * Controlar los valores que deben tener estado y mensaje
       */
      expect(validarEntrada).toHaveBeenCalledTimes(1);
      expect(validarEntrada).toHaveBeenCalledWith('FEST-2026');

      expect(component.estado).toBe('exito');
      expect(component.mensaje).toBe('Acceso concedido');
    });

    // TODO - Una respuesta recibida correctamente también puede indicar que el
    // código no está autorizado; en ese caso se muestra el rechazo.
    it('muestra el rechazo de una entrada válida para la persona', async () => {
      // Resolver el mock con valores de rechazo
      validarEntrada.mockResolvedValue({
        autorizada: false,
        mensaje: 'Código rechazado',
      } satisfies ResultadoEntrada);
      // Definir los valores del component
      prepararFormulario();
      // Llamar a solicitarAcceso
      await component.solicitarAcceso();
      //Controlar los valores que deben tener estado y mensaje
      // Comprobamos el estado y el mensaje.
      expect(component.estado).toBe('error');
      expect(component.mensaje).toBe('Código rechazado');
      expect(validarEntrada).toHaveBeenCalledTimes(1);
    });

    // Convierte un fallo de la promesa en un mensaje de error que el usuario
    // puede ver, en lugar de dejar la interfaz en estado de carga.
    it('convierte un rechazo de la promesa en un error visible', async () => {
      // Comprobar el valor del mock si hay un Error
      validarEntrada.mockRejectedValue(
        new Error('Fallo de conexión')
      );
      // Definir los valores del component
      prepararFormulario();
      // Llamar a solicitarAcceso
      await component.solicitarAcceso();
      //Controlar los valores que deben tener estado y mensaje
      expect(component.estado).toBe('error');
      expect(component.mensaje).toBe('No se ha podido consultar la entrada. Inténtalo de nuevo.');
      expect(validarEntrada).toHaveBeenCalledTimes(1);
    });
  });

  // Comprueba el resultado que se muestra en la plantilla y el comportamiento
  // del mensaje temporal que desaparece mediante un temporizador.
  describe('DOM y timers', () => {
    
    /* TODO - Después de una respuesta autorizada, el resultado debe aparecer en el
     * DOM con la clase CSS que representa un estado correcto.
     */
    it('pinta el resultado en el DOM después de una respuesta correcta', async () => {
      // Resolver el mock con los valores cuando hay acceso concedido
      validarEntrada.mockResolvedValue({
        autorizada: true,
        mensaje: 'Acceso concedido',
      } satisfies ResultadoEntrada);
      // Definir los valores del component
      component.nombre = 'Alex García';
      component.anyoNacimiento = new Date().getFullYear() - 25;
      component.codigoEntrada = 'FEST-2026';
      // Llamar a solicitarAcceso
      await component.solicitarAcceso();
      // Detectar los cambios del fixture
      fixture.detectChanges();
      //Observamos el selector con class="result"
      const resultado = fixture.nativeElement.querySelector('.result');
      // Comprobar los valores para textContent y classList
      expect(resultado.textContent).toContain('Acceso concedido');
      expect(resultado.classList.contains('success')).toBe(true);
    });

    // TODO - Comprueba que la plantilla muestra los campos, textos y ayuda necesarios
    // para que el usuario pueda completar y enviar el formulario.
    it('muestra los campos y textos principales del formulario', () => {
      // Crear una variable "html" de tipo HTMLElement
      const html = fixture.nativeElement as HTMLElement;
      /* Comprobar que el ion-card-title contiene el texto "Valida tu entrada"
       * textContent debe contener "Nombre"
       * textContent debe contener "Año de nacimiento"
       * textContent debe contener "Código de entrada"
       */
      const titulo = html.querySelector('ion-card-title');
      expect(titulo?.textContent).toContain('Valida tu entrada');
      expect(html.textContent).toContain('Nombre');
      expect(html.textContent).toContain('Año de nacimiento');
      expect(html.textContent).toContain('Código de entrada');
      /* Comprobar el textContent del ion-button sea "Solicitar acceso" 
       * Comprobar que el elemento con id="codigo-entrada-ayuda" contenga el texto "FEST-2026"
       */
      expect(html.querySelectorAll('ion-input')).toHaveLength(3);
      
      const boton = html.querySelector('ion-button');
      expect(boton?.textContent).toContain('Solicitar acceso');
      
      const ayuda = html.querySelector('#codigo-entrada-ayuda');
      expect(ayuda?.textContent).toContain('FEST-2026');
      expect(ayuda?.textContent).toContain('VIP-2026');
    });

    // TODO - Verifica que el formulario refleja visualmente que la solicitud está en
    // curso, deshabilitando el botón y mostrando el spinner de carga.
    it('muestra el estado de carga mientras valida la entrada', async () => {
      /* DONE - En la llamada asíncrona necesitamos observar dos momentos diferentes
       *     1- Mientras se está consultando la entrada
       *     2- Cuando la consulta termina
       * Con esto creamos una promesa que queda pendiente.
       */
      let resolver!: (resultado: ResultadoEntrada) => void;
      validarEntrada.mockReturnValue(
        new Promise<ResultadoEntrada>((resolve) => {
          resolver = resolve;
        }),
      );

      // Definir los valores del component
      component.nombre = 'Alex García';
      component.anyoNacimiento = new Date().getFullYear() - 25;
      component.codigoEntrada = 'FEST-2026';
      // Llamar a solicitarAcceso
      const solicitud = component.solicitarAcceso();
      // Detectar los cambios del fixture
      fixture.detectChanges();
      // Guardar en una variable el primer ion-button como ---> as HTMLElement & { disabled: boolean }
      const boton = fixture.nativeElement.querySelector(
        'ion-button'
      ) as HTMLElement & { disabled: boolean };
      // guardar en una variable el ion-spinner
      const spinner = fixture.nativeElement.querySelector('ion-spinner');
      /* Comprobar el estado cargando
       * Comprobar que boton.disabled es true
       * Comprobar que el spinner no sea null
       * Comprobar que el textContent contenga "Consultando"
       */
      expect(component.estado).toBe('cargando');
      expect(boton.disabled).toBe(true);
      expect(spinner).not.toBeNull();
      expect(boton.textContent).toContain('Consultando');
      // Modificar los valores de resolver para que autorizada sea true y el mensaje "Acceso concedido"
      resolver({
        autorizada: true,
        mensaje: 'Acceso concedido',
      });
      // Esperar la solicitud (variable que recoge lo que devuelve solicitarAcceso)
      await solicitud;
    });

    // TODO - Comprueba que una entrada rechazada se muestra en el DOM con el mensaje
    // recibido y las clases y atributos HTML correspondientes al error.
    it('pinta el resultado con la clase de error', async () => {
      // Resolver el mock de validarEntrada siendo autorizada false y el mensaje "Código rechazado"
      validarEntrada.mockResolvedValue({
        autorizada: false,
        mensaje: 'Código rechazado',
      } satisfies ResultadoEntrada);
      // Definir los valores del component
      component.nombre = 'Alex García';
      component.anyoNacimiento = new Date().getFullYear() - 25;
      component.codigoEntrada = 'FEST-2026';
      // Llamar a solicitarAcceso
      await component.solicitarAcceso();
      // Detectar los cambios del fixture
      fixture.detectChanges();
      // Definir en una variable el valor del selector con class result as HTMLElement
      const resultado = fixture.nativeElement.querySelector(
        '.result'
      ) as HTMLElement;
      /* Comprobar textContent 
       * Comprobar que classList sí contiene un class error
       * Comprobar que el atributo aria-live sea polite
       */
      expect(resultado.textContent).toContain('Código rechazado');
      expect(resultado.classList.contains('error')).toBe(true);
      expect(resultado.getAttribute('aria-live')).toBe('polite');
    });

    // TODO - Comprueba que la plantilla muestra un mensaje de error cuando faltan
    // datos obligatorios antes de consultar el servicio de entradas.
    it('muestra el error de formulario en el HTML', async () => {
      component.nombre = '';
      component.anyoNacimiento = new Date().getFullYear() - 25;
      component.codigoEntrada = '';
      // Llamar a solicitarAcceso
      await component.solicitarAcceso();
      // Detectar los cambios del fixture
      fixture.detectChanges();
      // Definir en una variable el valor del selector con class result as HTMLElement
      const resultado = fixture.nativeElement.querySelector(
        '.result'
      ) as HTMLElement;
      /* Comprobar textContent 
       * Comprobar que classList sí contiene un class error
       */
      expect(resultado.textContent).toContain('Completa un nombre, un año válido y el código de entrada.');
      expect(resultado.classList.contains('error')).toBe(true);
      expect(validarEntrada).not.toHaveBeenCalled();
    });

    // TODO- Los temporizadores simulados permiten avanzar el tiempo manualmente y
    // comprobar que el aviso permanece 4 segundos y después se limpia.
    it('borra el aviso cuando avanza el timer controlado', async () => {
      // Hacer uso de un timer falso
      vi.useFakeTimers();
      // Resolver el mock para autorizada true y mensaje "Temporal"
      validarEntrada.mockResolvedValue({
        autorizada: true,
        mensaje: 'Temporal',
      } satisfies ResultadoEntrada);
      // Definir los valores del component
      component.nombre = 'Alex García';
      component.anyoNacimiento = new Date().getFullYear() - 25;
      component.codigoEntrada = 'FEST-2026';
      /* Esperar la llamada a solicitarAcceso
       * Avanzar el tiempo hasta 3999
       * Comprobar que el mensaje sea Temporal
       */
      await component.solicitarAcceso();
      await vi.advanceTimersByTimeAsync(3999);
      expect(component.mensaje).toBe('Temporal');
      /* Avanzar 1ms
       * Comprobar que estado es inicial
       * Comprobar que mensaje sea ""
       */
      await vi.advanceTimersByTimeAsync(1);
      expect(component.estado).toBe('inicial');
      expect(component.mensaje).toBe('');
    });
  });

  // TODO - Comprueba que Angular permite reemplazar EntradaService por un mock mediante
  // inyección de dependencias, algo útil para aislar la página en una prueba.
  it('permite sustituir EdadService mediante el inyector', async () => {
    /* Este mock de edadSErvice devuelve valores controlados para comprobar qué datos recibe la página sin utilizar la implementación real del servicio.
     * Simula las llamadas a los métodos y sus respuestas
     */
    const edadServiceMock = {
      calcularEdad: vi.fn().mockReturnValue(25),
      esMayorDeEdad: vi.fn().mockReturnValue(true),
      esAñoDeNacimientoValido: vi.fn().mockReturnValue(true),
    };
    // Crear un mock de entradaService permite que el flujo termine sin llamar al servicio real: simula que el código está autorizado.
    const entradaServiceMock = {
      validarEntrada: vi.fn().mockResolvedValue({
        autorizada: true,
        mensaje: 'Acceso concedido desde el mock',
      } satisfies ResultadoEntrada),
    };
    // Se reinicia el módulo anterior para configurar esta prueba con otro proveedor de EdadService.
    // TODO - Definir los providers
    TestBed.resetTestingModule();

    TestBed.configureTestingModule({
      imports: [HomePage],
      providers: [
        { provide: EdadService, useValue: edadServiceMock },
        { provide: EntradaService, useValue: entradaServiceMock },
      ],
    });

    /* Se crea una segunda instancia de HomePage usando los servicios simulados.
     * Definir mockFixture mediante TestBed y crear componente HomePage
     * Definir mockComponent siendo este una nueva instancia de HomePage
     * Definir los valores de mockComponent.nombre y mockComponent.codigoEntrada
     */
    const mockFixture = TestBed.createComponent(HomePage);
    const mockComponent = mockFixture.componentInstance;

    mockFixture.detectChanges();

    mockComponent.nombre = 'Alex García';
    mockComponent.anyoNacimiento = 2000;
    mockComponent.codigoEntrada = 'FEST-2026';

    /* Al solicitar el acceso, la página debe utilizar las funciones del mock y completar el flujo como si la persona fuera mayor de edad.
     * Llamar a solicitarAcceso con la nueva instancia
     */
    await mockComponent.solicitarAcceso();

    /* Comprobar que calcularEdad se puede llamar
     * Comprobar que esMayorEdad se puede llamar con un valor (mismo valor definido en edadServiceMock)
     * Comprobar que estado tenga el valor exito
     */
    expect(TestBed.inject(EdadService)).toBe(edadServiceMock);
    expect(edadServiceMock.esAñoDeNacimientoValido).toHaveBeenCalledWith(2000);
    expect(edadServiceMock.calcularEdad).toHaveBeenCalledWith(2000);
    expect(edadServiceMock.esMayorDeEdad).toHaveBeenCalledWith(25);

    expect(entradaServiceMock.validarEntrada).toHaveBeenCalledWith('FEST-2026');

    expect(mockComponent.estado).toBe('exito');

    expect(mockComponent.mensaje).toBe('Acceso concedido desde el mock'
    );

    mockFixture.destroy();
  });
});
