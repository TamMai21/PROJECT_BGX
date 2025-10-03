import React from 'react';
import { Container } from 'react-bootstrap';
import RFIDReader from './components/RFIDReader';
import AppRoute from './routes/AppRoute';

function App() {
  return (
    <Container className="mt-5">
      <AppRoute />
    </Container>
  );
}

export default App;
