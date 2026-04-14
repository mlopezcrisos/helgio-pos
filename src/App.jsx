import { useState, useEffect } from 'react';
import Ticket from './Ticket';

function App() {
  const [currentTime, setCurrentTime] = useState(new Date());

  // Modals state
  const [showPriceModal, setShowPriceModal] = useState(false);
  const [showSummaryModal, setShowSummaryModal] = useState(false);

  // App data state
  const [dbProducts, setDbProducts] = useState([]);
  const [prices, setPrices] = useState({
    huevoBlanco: 42.50,
    azucarEstandar: 22.00
  });

  const obtenerPrecios = async () => {
    try {
      const response = await fetch('https://helgio-api.onrender.com/api/productos');
      const data = await response.json();
      setDbProducts(data);
      const nuevosPrecios = {};
      data.forEach(p => {
        const clave = p.codigo || (p.nombre.toLowerCase().includes('huevo') ? 'huevoBlanco' : 'azucarEstandar');
        nuevosPrecios[clave] = parseFloat(p.precio_kg);
      });
      setPrices(nuevosPrecios);
      console.log("Precios frescos de la BD:", data);
    } catch (error) {
      console.error("Valió queso la conexión:", error);
    }
  };

  useEffect(() => {
    obtenerPrecios();
  }, []);

  const [pesoActual, setPesoActual] = useState(0.00); // en kg
  const [cartItems, setCartItems] = useState([]);
  const [showAlert, setShowAlert] = useState(false);

  // Actualizar el reloj cada segundo
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handlePriceChange = (e) => {
    const { name, value } = e.target;
    setPrices(prev => ({
      ...prev,
      [name]: parseFloat(value) || 0
    }));
  };

  const handleAddProduct = (productName, priceId) => {
    if (pesoActual <= 0) {
      alert("El peso debe ser mayor a 0 para agregar al ticket.");
      return;
    }

    const dbProd = dbProducts.find(p =>
      (p.codigo && p.codigo.toLowerCase() === priceId.toLowerCase()) ||
      (p.nombre && p.nombre.toLowerCase().includes(productName.toLowerCase().split(' ')[0]))
    );
    if (!dbProd) {
      alert("Buscando el producto en la BD...");
      return;
    }

    const price = prices[priceId];
    const subtotal = pesoActual * price;

    setCartItems(prev => [
      ...prev,
      {
        id: Date.now() + Math.random(), // Evitar duplicados rápidos
        productId: dbProd.id,
        name: productName,
        weight: pesoActual,
        price,
        subtotal
      }
    ]);

    // Reiniciar báscula simulada después de agregar
    setPesoActual(0);
  };

  const totalTicket = cartItems.reduce((sum, item) => sum + item.subtotal, 0);

  const handleCobrar = async () => {
    if (cartItems.length === 0) return;

    const payload = {
      total: totalTicket,
      detalles: cartItems.map(item => ({
        producto_id: item.productId,
        kilos: item.weight,
        subtotal: item.subtotal
      }))
    };

    try {
      const response = await fetch('https://helgio-api.onrender.com/api/ventas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (response.ok) {
        console.log("¡Ticket guardado chingón!");

        // ¡DISPARAR LA IMPRESIÓN DEL NAVEGADOR!
        window.print();

        // Refrescar el resumen del día desde el backend
        actualizarResumen();
      }
    } catch (error) {
      console.error("Error al cobrar:", error);
    }

    // Limpieza
    setShowAlert(true);
    setCartItems([]);
    setPesoActual(0);

    setTimeout(() => {
      setShowAlert(false);
    }, 3000);
  };

  const removeCartItem = (id) => {
    setCartItems(prev => prev.filter(item => item.id !== id));
  };

  // Cálculos para el resumen
  const [resumenDia, setResumenDia] = useState({ ingresosTotales: 0, totalTickets: 0, volumenPorProducto: {} });

  const actualizarResumen = async () => {
    try {
      const resp = await fetch('https://helgio-api.onrender.com/api/resumen');
      if (resp.ok) {
        const data = await resp.json();
        setResumenDia(data);
      }
    } catch (e) {
      console.error("Error jalando resumen:", e);
    }
  };

  useEffect(() => {
    actualizarResumen();
  }, []);

  const { ingresosTotales, volumenPorProducto, totalTickets } = resumenDia;

  return (
    <>
      <div className="interfaz-app min-h-screen lg:h-screen w-screen overflow-y-auto lg:overflow-hidden flex flex-col lg:flex-row bg-slate-100 text-slate-800 font-sans selection:bg-orange-500 selection:text-white">
        {/* Columna Izquierda: Dashboard (60%) */}
        <div className="w-full lg:w-[60%] flex flex-col h-auto lg:h-full bg-slate-50 border-r border-slate-300 shadow-xl z-10 relative">
          {/* Header */}
          <header className="flex flex-col xl:flex-row justify-between items-center p-4 md:p-6 bg-slate-900 text-white shadow-md gap-4 xl:gap-0">
            <div className="w-full xl:w-auto text-center xl:text-left">
              <h1 className="text-2xl md:text-3xl font-black tracking-tight text-white/90 uppercase flex items-center justify-center xl:justify-start gap-2">
                Distribuidora
                <span className="text-orange-500 text-3xl md:text-4xl block font-extrabold shadow-sm -mt-0.5 tracking-wider">
                  HelGio<span className="text-white">.</span>
                </span>
              </h1>
            </div>
            <div className="flex flex-col items-center xl:items-end gap-3 w-full xl:w-auto">
              <div className="text-xl md:text-2xl font-mono text-slate-300 font-semibold tracking-wider">
                {currentTime.toLocaleTimeString('es-MX', { hour12: true })}
              </div>
              <div className="flex flex-wrap justify-center gap-3">
                <button
                  onClick={() => setShowSummaryModal(true)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-600 transition-colors rounded-lg font-bold text-sm tracking-wide shadow-inner active:scale-95 flex items-center gap-2"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  Resumen del Día
                </button>
                <button
                  onClick={() => setShowPriceModal(true)}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 border border-slate-600 transition-colors rounded-lg font-bold text-sm tracking-wide shadow-inner active:scale-95 flex items-center gap-2"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-orange-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
                  </svg>
                  Actualizar Precios
                </button>
              </div>
            </div>
          </header>

          {/* Panel Báscula */}
          <section className="p-8 pb-4 flex-col flex items-center justify-center">
            <div className="w-full max-w-2xl bg-black rounded-3xl p-6 shadow-2xl ring-4 ring-slate-800 relative overflow-hidden group">
              {/* Detalles visuales industriales */}
              <div className="absolute top-2 right-4 flex space-x-2">
                <div className="w-3 h-3 rounded-full bg-red-600 animate-pulse shadow-[0_0_8px_rgba(220,38,38,0.8)]"></div>
                <div className="w-3 h-3 rounded-full bg-slate-600"></div>
              </div>
              <div className="absolute inset-0 bg-gradient-to-b from-transparent to-white/5 pointer-events-none"></div>

              <h2 className="text-slate-400 font-semibold tracking-widest text-sm uppercase mb-2">Báscula Principal (Kg)</h2>
              <div className="bg-slate-900 border border-slate-700/50 rounded-xl p-6 flex justify-between items-end">
                <span className="text-7xl font-mono shrink-0 font-black text-green-400 tracking-tighter drop-shadow-[0_0_12px_rgba(74,222,128,0.5)]">
                  {parseFloat(pesoActual).toFixed(3)}
                </span>
                <span className="text-4xl text-slate-500 font-bold ml-4">kg</span>
              </div>

              {/* Simulador */}
              <div className="mt-8">
                <div className="flex justify-between text-xs text-slate-500 font-bold mb-2 px-1">
                  <span>SIMULADOR 0KG</span>
                  <span>Max 100KG</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="0.05"
                  value={pesoActual}
                  onChange={(e) => setPesoActual(parseFloat(e.target.value))}
                  className="w-full h-3 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-orange-500 border border-slate-700 focus:outline-none focus:ring-2 focus:ring-orange-500/50"
                />
              </div>
            </div>
          </section>

          {/* Grid de Productos */}
          <main className="flex-1 p-8 pt-4 overflow-y-auto">
            <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-3">
              <span className="w-8 h-1 bg-orange-500 rounded-full inline-block"></span>
              Productos Rápidos
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 xl:gap-8 h-auto lg:h-[calc(100%-3rem)] pb-6 lg:pb-0">
              {/* Producto 1 */}
              <button
                onClick={() => handleAddProduct('Huevo Blanco', 'huevoBlanco')}
                className="group relative bg-white border-2 border-slate-200 rounded-3xl p-6 xl:p-8 text-left hover:border-orange-500 hover:shadow-xl hover:-translate-y-1 transition-all flex flex-col justify-between h-full min-h-[250px] active:scale-[0.98] overflow-hidden"
              >
                <div className="absolute -right-8 -top-8 w-48 h-48 bg-orange-50 rounded-full group-hover:scale-150 transition-transform duration-500 ease-out z-0"></div>
                <h4 className="text-3xl xl:text-4xl font-black text-slate-800 z-10 break-words leading-tight">Huevo Blanco</h4>
                <div className="z-10 mt-6 bg-white/80 backdrop-blur rounded-xl p-4 w-full flex flex-col">
                  <span className="block text-sm font-bold text-slate-400 uppercase tracking-wider mb-1">Precio x Kg</span>
                  <span className="text-4xl font-extrabold text-orange-600">${(prices.huevoBlanco || 0).toFixed(2)}</span>
                  <div className="mt-4 flex justify-center w-full">
                    <img src="/white_egg_icon.png" alt="Huevo Blanco" className="h-24 mix-blend-multiply object-contain drop-shadow-md" />
                  </div>
                </div>
              </button>

              {/* Producto 2 */}
              <button
                onClick={() => handleAddProduct('Azúcar Estándar', 'azucarEstandar')}
                className="group relative bg-white border-2 border-slate-200 rounded-3xl p-6 xl:p-8 text-left hover:border-amber-500 hover:shadow-xl hover:-translate-y-1 transition-all flex flex-col justify-between h-full min-h-[250px] active:scale-[0.98] overflow-hidden"
              >
                <div className="absolute -right-8 -top-8 w-48 h-48 bg-amber-50 rounded-full group-hover:scale-150 transition-transform duration-500 ease-out z-0"></div>
                <h4 className="text-3xl xl:text-4xl font-black text-slate-800 z-10 break-words leading-tight">Azúcar Estándar</h4>
                <div className="z-10 mt-6 bg-white/80 backdrop-blur rounded-xl p-4 w-full flex flex-col">
                  <span className="block text-sm font-bold text-slate-400 uppercase tracking-wider mb-1">Precio x Kg</span>
                  <span className="text-4xl font-extrabold text-amber-600">${(prices.azucarEstandar || 0).toFixed(2)}</span>
                  <div className="mt-4 flex justify-center w-full">
                    <img src="/sugar_bag.jpg" alt="Azúcar Estándar" className="h-24 mix-blend-multiply object-contain drop-shadow-md" />
                  </div>
                </div>
              </button>
            </div>
          </main>
        </div>

        {/* Columna Derecha: Ticket de Venta (40%) */}
        <div className="w-full lg:w-[40%] flex flex-col h-auto lg:h-full bg-white relative min-h-[500px]">
          <div className="p-6 bg-slate-50 border-b border-slate-200">
            <h2 className="text-2xl font-black text-slate-800 uppercase tracking-widest flex items-center gap-3">
              <span>Ticket Actual</span>
              <span className="bg-slate-800 text-white text-sm py-1 px-3 rounded-full">{cartItems.length} items</span>
            </h2>
          </div>

          {/* Lista de productos */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-100/50">
            {cartItems.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 opacity-60">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-24 w-24 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
                <p className="text-lg font-bold uppercase tracking-widest">Esperando Productos...</p>
              </div>
            ) : (
              cartItems.map((item) => (
                <div key={item.id} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between group hover:shadow-md transition-shadow relative overflow-hidden">
                  <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-slate-800 group-hover:bg-slate-600 transition-colors"></div>
                  <div className="pl-3 flex-1">
                    <h4 className="font-extrabold text-slate-800 text-lg">{item.name}</h4>
                    <div className="flex justify-between items-center text-sm mt-1">
                      <span className="text-slate-500 font-semibold">{Number(item.weight).toFixed(3)} kg</span>
                      <span className="text-slate-400">@ ${item.price.toFixed(2)}/kg</span>
                    </div>
                  </div>
                  <div className="text-right ml-4 flex flex-col items-end gap-1">
                    <span className="text-xl font-black text-slate-900">${item.subtotal.toFixed(2)}</span>
                    <button
                      onClick={() => removeCartItem(item.id)}
                      className="text-red-400 hover:text-red-600 text-xs font-bold uppercase tracking-wider px-2 py-1 bg-red-50 hover:bg-red-100 rounded opacity-0 group-hover:opacity-100 transition-all focus:opacity-100">
                      Eliminar
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer del Ticket */}
          <div className="bg-white border-t-2 border-slate-200 p-6 shadow-[0_-10px_30px_rgba(0,0,0,0.05)] z-20">
            <div className="flex justify-between items-end mb-6 bg-slate-50 p-4 rounded-xl border border-slate-100">
              <span className="text-xl font-bold text-slate-500 uppercase tracking-wider">Total a cobrar</span>
              <span className="text-5xl font-black text-slate-900 tracking-tighter">
                ${totalTicket.toFixed(2)}
              </span>
            </div>

            <button
              onClick={handleCobrar}
              disabled={cartItems.length === 0}
              className={`w-full py-5 rounded-2xl font-black text-2xl tracking-wide uppercase transition-all flex items-center justify-center gap-3 shadow-xl ${cartItems.length > 0
                ? 'bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 text-white hover:scale-[1.02] active:scale-95 shadow-emerald-500/30 ring-4 ring-emerald-500/20'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed border-2 border-slate-200'
                }`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              Cobrar e Imprimir
            </button>
          </div>
        </div>

        {/* Alerta Éxito */}
        {showAlert && (
          <div className="absolute inset-0 z-[60] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm">
            <div className="bg-white rounded-3xl p-10 transform transition-all scale-100 opacity-100 shadow-2xl flex flex-col items-center border-4 border-emerald-500 max-w-sm w-full animate-[bounce_0.5s_cubic-bezier(0.175,0.885,0.32,1.275)]">
              <div className="w-24 h-24 bg-emerald-100 rounded-full flex items-center justify-center mb-6">
                <svg className="w-12 h-12 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="3">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"></path>
                </svg>
              </div>
              <h3 className="text-3xl font-black text-slate-800 mb-2">¡Cobro Exitoso!</h3>
              <p className="text-slate-500 font-semibold mb-8 text-center text-lg">El ticket se está imprimiendo...</p>
              <button
                onClick={() => setShowAlert(false)}
                className="w-full py-4 bg-slate-800 text-white rounded-xl font-bold text-lg hover:bg-slate-700 active:scale-95 transition-transform"
              >
                Siguiente Cliente
              </button>
            </div>
          </div>
        )}

        {/* Modal Resumen del Día */}
        {showSummaryModal && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-[4px]">
            <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden animate-[fadeIn_0.2s_ease-out]">
              <div className="bg-slate-900 p-6 flex justify-between items-center border-b-4 border-orange-500">
                <h3 className="text-2xl font-black text-white flex items-center gap-3">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-orange-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  Resumen del Día / Corte de Caja
                </h3>
                <button
                  onClick={() => setShowSummaryModal(false)}
                  className="text-slate-400 hover:text-white transition-colors bg-slate-800 p-2 rounded-full hover:bg-slate-700"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div className="p-8">
                <div className="grid grid-cols-2 gap-8 mb-8">
                  {/* Panel Ingresos */}
                  <div className="bg-emerald-50 rounded-2xl p-6 border border-emerald-100 flex flex-col justify-center items-center text-center">
                    <span className="text-emerald-800 font-bold uppercase tracking-widest text-sm mb-2">Ingresos Totales</span>
                    <span className="text-5xl font-black text-emerald-600 tracking-tighter">${(ingresosTotales || 0).toFixed(2)}</span>
                    <span className="text-emerald-600/70 mt-2 font-medium text-sm">{totalTickets} tickets expedidos</span>
                  </div>

                  {/* Panel Volumen */}
                  <div className="bg-blue-50 rounded-2xl p-6 border border-blue-100">
                    <h4 className="text-blue-800 font-bold uppercase tracking-widest text-sm mb-4 text-center">Volumen Vendido (Kg)</h4>
                    {Object.keys(volumenPorProducto).length === 0 ? (
                      <p className="text-center text-blue-400 font-medium h-full flex items-center justify-center pb-4">Sin ventas aún.</p>
                    ) : (
                      <ul className="space-y-3">
                        {Object.entries(volumenPorProducto).map(([nombre, kilos]) => (
                          <li key={nombre} className="flex justify-between items-center bg-white/60 p-3 rounded-lg">
                            <span className="font-bold text-slate-700">{nombre}</span>
                            <span className="font-black text-blue-600 bg-blue-100 px-3 py-1 rounded-md">{kilos.toFixed(3)} kg</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                <button
                  onClick={() => setShowSummaryModal(false)}
                  className="w-full py-4 bg-slate-900 text-white rounded-xl font-bold text-lg hover:bg-slate-800 active:scale-95 transition-all shadow-lg shadow-slate-900/20"
                >
                  Cerrar Modal
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal Actualizar Precios */}
        {showPriceModal && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-[2px]">
            <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden animate-[fadeIn_0.2s_ease-out]">
              <div className="bg-slate-900 p-6 flex justify-between items-center">
                <h3 className="text-2xl font-black text-white">Configurar Precios</h3>
                <button
                  onClick={() => setShowPriceModal(false)}
                  className="text-slate-400 hover:text-white transition-colors bg-slate-800 p-2 rounded-full hover:bg-slate-700"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div className="p-8 space-y-6">
                <p className="text-slate-500 font-semibold text-sm bg-blue-50 text-blue-800 p-3 rounded-lg border border-blue-100">Actualiza los precios base por Kg. Los cambios afectarán solo a los nuevos productos agregados.</p>

                <div className="space-y-4">
                  <div className="flex flex-col">
                    <label className="text-sm font-bold text-slate-700 mb-1">Huevo Blanco ($)</label>
                    <input type="number" name="huevoBlanco" value={prices.huevoBlanco} onChange={handlePriceChange} className="w-full text-xl font-bold bg-slate-50 border-2 border-slate-200 p-3 rounded-xl focus:outline-none focus:border-orange-500 transition-colors" />
                  </div>
                  <div className="flex flex-col">
                    <label className="text-sm font-bold text-slate-700 mb-1">Azúcar Estándar ($)</label>
                    <input type="number" name="azucarEstandar" value={prices.azucarEstandar} onChange={handlePriceChange} className="w-full text-xl font-bold bg-slate-50 border-2 border-slate-200 p-3 rounded-xl focus:outline-none focus:border-orange-500 transition-colors" />
                  </div>
                </div>
                <button
                  onClick={async () => {
                    try {
                      await fetch('https://helgio-api.onrender.com/api/productos', {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ precios: prices })
                      });
                    } catch (e) {
                      console.error("Error al guardar precios:", e);
                    }
                    setShowPriceModal(false);
                  }}
                  className="w-full mt-4 py-4 bg-slate-900 text-white rounded-xl font-bold text-lg hover:bg-slate-800 active:scale-95 transition-all shadow-lg shadow-slate-900/20"
                >
                  Guardar en BD y Cerrar
                </button>
              </div>
            </div>
          </div>
        )}

      </div>

      {/* Componente del Ticket para impresiones térmicas */}
      <Ticket carrito={cartItems} total={totalTicket} />
    </>
  );
}

export default App;
