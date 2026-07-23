import React from 'react';
import renderer from 'react-test-renderer';
import App from '../App';

it('renders the T1 placeholder without crashing', () => {
  renderer.create(<App />);
});
