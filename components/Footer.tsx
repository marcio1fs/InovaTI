import React from 'react';

const Footer: React.FC = () => {
  return (
    <footer className="bg-zinc-900 border-t border-zinc-800">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 text-center text-slate-500">
        <p>&copy; {new Date().getFullYear()} InovaTI. Todos os direitos reservados.</p>
        <a href="/privacidade.html" className="inline-block mt-2 text-slate-400 underline">Privacidade</a>
      </div>
    </footer>
  );
};

export default Footer;