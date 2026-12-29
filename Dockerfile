FROM node:22-slim
WORKDIR /app
COPY serveur.js package.json ./
COPY public ./public
ENV DONNEES=/donnees PORT=3000
VOLUME /donnees
EXPOSE 3000
CMD ["node", "serveur.js"]
