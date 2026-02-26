import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';

export default function DispensingPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [statusMsg, setStatusMsg] = useState('Starting dispensing...');

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await axios.get(`/api/orders/${orderId}/status/`);
        setStatusMsg(res.data.message || 'Dispensing...');
        if (res.data.status === 'DISPENSED' || res.data.status === 'FAILED') {
          clearInterval(interval);
          setTimeout(() => {
            navigate('/'); // redirect to home
          }, 2000); // 2 sec delay before redirect
        }
      } catch (err) {
        clearInterval(interval);
        navigate('/');
      }
    }, 2000); // poll every 2 sec

    return () => clearInterval(interval);
  }, [orderId, navigate]);

  return (
    <div style={{
      display:'flex', flexDirection:'column', justifyContent:'center', alignItems:'center',
      height:'100vh', background:'#f2f2f2', textAlign:'center'
    }}>
      <h2>{statusMsg}</h2>
      <div className="loader" style={{
        marginTop:'20px',
        border:'16px solid #f3f3f3',
        borderTop:'16px solid #3498db',
        borderRadius:'50%',
        width:'120px',
        height:'120px',
        animation:'spin 2s linear infinite'
      }}></div>
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}