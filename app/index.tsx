import React from 'react';
import { Provider } from 'react-redux';
import RootNavigator from '../navigation/RootNavigator';
import { AuthProvider } from '../contexts/AuthContext';
import store from '../store/store';

export default function Page() {
  return (
    <Provider store={store}>
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </Provider>
  );
}
