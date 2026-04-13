import React from 'react';

const Ticket = ({ carrito, total }) => {
    // Sacamos la fecha y hora actual para el recibo
    const fechaActual = new Date().toLocaleString('es-MX');

    return (
        <div className="ticket-impresion">
            {/* CABECERA */}
            <div style={{ textAlign: 'center', marginBottom: '10px' }}>
                <h2 style={{ margin: '0', fontSize: '18px', fontWeight: 'bold' }}>DISTRIBUIDORA HELGIO</h2>
                <p style={{ margin: '0', fontSize: '12px' }}>Sucursal Centro</p>
                <p style={{ margin: '0', fontSize: '12px' }}>{fechaActual}</p>
            </div>

            <p style={{ borderBottom: '1px dashed black', margin: '5px 0' }}></p>

            {/* DESGLOSE DE PRODUCTOS */}
            <table style={{ width: '100%', textAlign: 'left', fontSize: '13px' }}>
                <thead>
                    <tr>
                        <th>CANT</th>
                        <th>PRODUCTO</th>
                        <th style={{ textAlign: 'right' }}>SUBT</th>
                    </tr>
                </thead>
                <tbody>
                    {carrito.map((item, index) => (
                        <tr key={index}>
                            <td style={{ verticalAlign: 'top' }}>{Number(item.weight).toFixed(3)}kg</td>
                            <td>{item.name}</td>
                            <td style={{ textAlign: 'right' }}>${item.subtotal.toFixed(2)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>

            <p style={{ borderBottom: '1px dashed black', margin: '5px 0' }}></p>

            {/* TOTAL */}
            <div style={{ textAlign: 'right', fontSize: '16px', fontWeight: 'bold', marginTop: '10px' }}>
                TOTAL: ${total.toFixed(2)}
            </div>

            <div style={{ textAlign: 'center', marginTop: '20px', fontSize: '12px' }}>
                <p>¡Gracias por su compra!</p>
            </div>
        </div>
    );
};

export default Ticket;
