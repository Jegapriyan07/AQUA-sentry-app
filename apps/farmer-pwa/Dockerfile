FROM node:20-alpine

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .

ARG VITE_DATA_MODE=mock
ENV VITE_DATA_MODE=$VITE_DATA_MODE

EXPOSE 5173
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
