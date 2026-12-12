import React from 'react';

const Portfolio: React.FC = () => {
  return (
    <section id="portfolio" className="py-20 sm:py-28 bg-zinc-800/50 animate-fade-in" style={{ animationDelay: '300ms', opacity: 0 }}>
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">Portfólio</h2>
          <p className="mt-4 max-w-2xl mx-auto text-lg text-slate-400">Conheça meu trabalho e acompanhe as próximas atualizações.</p>
        </div>
        <div className="max-w-2xl mx-auto rounded-lg border border-zinc-700 bg-zinc-800 p-8 text-center">
          <h3 className="text-xl font-bold text-white">Projetos em preparação para apresentação</h3>
          <p className="mt-4 text-slate-400">Estou organizando os projetos e suas demonstrações para compartilhar por aqui. Enquanto isso, conheça meu perfil no GitHub ou entre em contato para conversar sobre o que você precisa.</p>
          <a href="https://github.com/marcio1fs" target="_blank" rel="noopener noreferrer" className="inline-block mt-6 text-sky-400 underline">Visitar meu GitHub</a>
        </div>
      </div>
    </section>
  );
};

export default Portfolio;